import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../../core/config/api_config.dart';
import '../../../core/network/authenticated_client.dart';
import '../../../core/storage/secure_token_storage.dart';
import '../domain/delivery_tracking.dart';

final trackingSocketConnectionFactoryProvider =
    Provider<TrackingSocketConnection Function()>((ref) {
      final tokenStorage = ref.watch(tokenStorageProvider);
      final authenticatedClient = ref.watch(authenticatedClientProvider);
      return () => TrackingSocketService(
        baseUrl: ApiConfig.baseUrl,
        tokenProvider: tokenStorage.readAccessToken,
        refreshAccessToken: authenticatedClient.refreshAccessToken,
      );
    });

enum TrackingRealtimeStatus {
  connecting,
  live,
  reconnecting,
  unavailable,
  ended,
}

sealed class TrackingSocketEvent {
  const TrackingSocketEvent();
}

final class TrackingConnectionChanged extends TrackingSocketEvent {
  const TrackingConnectionChanged(this.status);

  final TrackingRealtimeStatus status;
}

final class TrackingLocationReceived extends TrackingSocketEvent {
  const TrackingLocationReceived(this.location);

  final DeliveryTrackingLocation location;
}

final class TrackingEndedReceived extends TrackingSocketEvent {
  const TrackingEndedReceived({required this.status});

  final String status;
}

final class TrackingJoinRejected extends TrackingSocketEvent {
  const TrackingJoinRejected({this.statusCode, required this.message});

  final int? statusCode;
  final String message;
}

abstract interface class TrackingSocketConnection {
  Stream<TrackingSocketEvent> get events;

  Future<void> start(String deliveryId);

  Future<void> pause();

  Future<void> resume();

  Future<void> dispose();
}

abstract interface class TrackingSocketClient {
  bool get connected;

  void on(String event, void Function(dynamic data) handler);

  void off(String event);

  void emitWithAck(
    String event,
    Map<String, Object?> payload,
    void Function(dynamic data) ack,
  );

  void connect();

  void disconnect();

  void dispose();
}

abstract interface class TrackingSocketClientFactory {
  TrackingSocketClient create({
    required String baseUrl,
    required Future<String?> Function() tokenProvider,
  });
}

final class TrackingSocketService implements TrackingSocketConnection {
  TrackingSocketService({
    required this.baseUrl,
    required this.tokenProvider,
    required this.refreshAccessToken,
    TrackingSocketClientFactory? clientFactory,
  }) : _clientFactory = clientFactory ?? const IoTrackingSocketClientFactory();

  final String baseUrl;
  final Future<String?> Function() tokenProvider;
  final Future<String> Function() refreshAccessToken;
  final TrackingSocketClientFactory _clientFactory;
  final StreamController<TrackingSocketEvent> _events =
      StreamController<TrackingSocketEvent>.broadcast(sync: true);

  TrackingSocketClient? _client;
  String? _deliveryId;
  bool _started = false;
  bool _joined = false;
  bool _joinInFlight = false;
  bool _ended = false;
  bool _disposed = false;
  bool _hasConnected = false;
  bool _authRefreshAttempted = false;
  bool _authRefreshInFlight = false;
  bool _paused = false;

  @override
  Stream<TrackingSocketEvent> get events => _events.stream;

  @override
  Future<void> start(String deliveryId) async {
    if (_disposed || _started) return;
    _started = true;
    _deliveryId = deliveryId;
    _emitStatus(TrackingRealtimeStatus.connecting);

    final token = await tokenProvider();
    if (_disposed) return;
    if (token == null || token.isEmpty) {
      _emitStatus(TrackingRealtimeStatus.unavailable);
      return;
    }

    final client = _clientFactory.create(
      baseUrl: baseUrl,
      tokenProvider: tokenProvider,
    );
    _client = client;
    _attachListeners(client);
    if (!_paused) client.connect();
  }

  void _attachListeners(TrackingSocketClient client) {
    client.on('connect', (_) => _handleConnect());
    client.on('disconnect', (_) => _handleDisconnect());
    client.on('connect_error', _handleConnectError);
    client.on('reconnect_attempt', (_) {
      if (!_paused && !_ended && !_disposed) {
        _emitStatus(TrackingRealtimeStatus.reconnecting);
      }
    });
    client.on('reconnect_failed', (_) {
      if (!_paused && !_ended && !_disposed) {
        _emitStatus(TrackingRealtimeStatus.unavailable);
      }
    });
    client.on('exception', _handleException);
    client.on('tracking:location', _handleLocation);
    client.on('tracking:ended', _handleEnded);
  }

  void _handleConnect() {
    if (_disposed || _ended) return;
    if (_paused) {
      _client?.disconnect();
      return;
    }
    if (_hasConnected) {
      _emitStatus(TrackingRealtimeStatus.reconnecting);
    }
    _hasConnected = true;
    _joined = false;
    _joinInFlight = false;
    _joinRoom();
  }

  void _handleDisconnect() {
    _joined = false;
    _joinInFlight = false;
    if (!_paused && !_disposed && !_ended) {
      _emitStatus(TrackingRealtimeStatus.reconnecting);
    }
  }

  Future<void> _handleConnectError(dynamic error) async {
    if (_paused || _disposed || _ended) return;
    if (_isAuthorizationError(error) &&
        !_authRefreshAttempted &&
        !_authRefreshInFlight) {
      _authRefreshAttempted = true;
      _authRefreshInFlight = true;
      try {
        await refreshAccessToken();
        if (!_paused && !_disposed && !_ended) {
          _client?.disconnect();
          _client?.connect();
          return;
        }
      } catch (_) {
        // The existing Auth flow will expire the session when HTTP next checks it.
      } finally {
        _authRefreshInFlight = false;
      }
    }
    _emitStatus(TrackingRealtimeStatus.unavailable);
  }

  void _joinRoom() {
    final client = _client;
    final deliveryId = _deliveryId;
    if (client == null ||
        deliveryId == null ||
        !client.connected ||
        _joined ||
        _joinInFlight ||
        _paused ||
        _ended ||
        _disposed) {
      return;
    }

    _joinInFlight = true;
    client.emitWithAck('tracking:join', {'deliveryId': deliveryId}, (data) {
      _joinInFlight = false;
      if (_disposed || _ended) return;
      try {
        final ack = _asStringMap(data);
        if (ack['joined'] != true || ack['deliveryId'] != deliveryId) {
          throw const FormatException('Invalid tracking:join ACK');
        }
        _joined = true;
        _authRefreshAttempted = false;
        final location = ack['location'];
        if (location != null) {
          _events.add(
            TrackingLocationReceived(_parseLocation(location, deliveryId)),
          );
        }
        _emitStatus(TrackingRealtimeStatus.live);
      } catch (_) {
        _emitStatus(TrackingRealtimeStatus.unavailable);
      }
    });
  }

  void _handleLocation(dynamic data) {
    if (!_joined || _disposed || _ended) return;
    final deliveryId = _deliveryId;
    if (deliveryId == null) return;
    try {
      _events.add(TrackingLocationReceived(_parseLocation(data, deliveryId)));
    } catch (_) {
      // Ignore malformed or cross-room events.
    }
  }

  void _handleEnded(dynamic data) {
    if (_disposed || _ended) return;
    try {
      final payload = _asStringMap(data);
      if (payload['deliveryId'] != _deliveryId ||
          payload['status'] != 'DELIVERED') {
        throw const FormatException('Invalid tracking:ended payload');
      }
      _ended = true;
      _events.add(const TrackingEndedReceived(status: 'DELIVERED'));
      _emitStatus(TrackingRealtimeStatus.ended);
      _leaveRoom();
      _client?.disconnect();
    } catch (_) {
      // Ignore malformed or cross-room events.
    }
  }

  void _handleException(dynamic data) {
    if (_disposed || _ended) return;
    final error = _parseSocketError(data);
    _events.add(TrackingJoinRejected(statusCode: error.$1, message: error.$2));
    _emitStatus(TrackingRealtimeStatus.unavailable);
  }

  void _leaveRoom() {
    final client = _client;
    final deliveryId = _deliveryId;
    if (!_joined || client == null || deliveryId == null || !client.connected) {
      _joined = false;
      return;
    }
    _joined = false;
    client.emitWithAck('tracking:leave', {'deliveryId': deliveryId}, (_) {});
  }

  @override
  Future<void> pause() async {
    if (_paused || _disposed || _ended) return;
    _paused = true;
    _leaveRoom();
    _client?.disconnect();
  }

  @override
  Future<void> resume() async {
    if (!_paused || !_started || _disposed || _ended) return;
    _paused = false;
    _emitStatus(TrackingRealtimeStatus.connecting);
    final client = _client;
    if (client == null) return;
    if (client.connected) {
      _joinRoom();
    } else {
      client.connect();
    }
  }

  @override
  Future<void> dispose() async {
    if (_disposed) return;
    _disposed = true;
    _leaveRoom();
    final client = _client;
    if (client != null) {
      for (final event in const [
        'connect',
        'disconnect',
        'connect_error',
        'reconnect_attempt',
        'reconnect_failed',
        'exception',
        'tracking:location',
        'tracking:ended',
      ]) {
        client.off(event);
      }
      client.dispose();
    }
    await _events.close();
  }

  DeliveryTrackingLocation _parseLocation(dynamic data, String deliveryId) {
    final payload = _asStringMap(data);
    final payloadDeliveryId = payload['deliveryId'];
    if (payloadDeliveryId != null && payloadDeliveryId != deliveryId) {
      throw const FormatException('Unexpected delivery location');
    }
    return DeliveryTrackingLocation.fromJson(payload);
  }

  (int?, String) _parseSocketError(dynamic data) {
    var payload = data;
    if (payload is Map && payload['message'] is Map) {
      payload = payload['message'];
    }
    if (payload is Map) {
      final map = Map<String, Object?>.from(payload);
      final statusCode = map['statusCode'];
      final message = map['message'];
      return (
        statusCode is int ? statusCode : null,
        message is String ? message : 'Accès au suivi refusé',
      );
    }
    return (null, 'Accès au suivi refusé');
  }

  bool _isAuthorizationError(dynamic error) {
    final message = error is Map
        ? '${error['message'] ?? error['data'] ?? error}'
        : '$error';
    final normalized = message.toLowerCase();
    return normalized.contains('non autoris') ||
        normalized.contains('unauthorized') ||
        normalized.contains('jwt');
  }

  Map<String, Object?> _asStringMap(dynamic data) {
    if (data is! Map) throw const FormatException('Invalid socket payload');
    return Map<String, Object?>.from(data);
  }

  void _emitStatus(TrackingRealtimeStatus status) {
    if (!_events.isClosed) _events.add(TrackingConnectionChanged(status));
  }
}

final class IoTrackingSocketClientFactory
    implements TrackingSocketClientFactory {
  const IoTrackingSocketClientFactory();

  @override
  TrackingSocketClient create({
    required String baseUrl,
    required Future<String?> Function() tokenProvider,
  }) {
    final options = io.OptionBuilder()
        .setTransports(['websocket'])
        .disableAutoConnect()
        .enableForceNew()
        .enableReconnection()
        .setReconnectionAttempts(5)
        .setReconnectionDelay(1000)
        .setReconnectionDelayMax(5000)
        .setTimeout(10000)
        .setAuthFn((callback) async {
          callback({'token': await tokenProvider()});
        })
        .build();
    return IoTrackingSocketClient(io.io(baseUrl, options));
  }
}

final class IoTrackingSocketClient implements TrackingSocketClient {
  IoTrackingSocketClient(this._socket);

  final io.Socket _socket;

  @override
  bool get connected => _socket.connected;

  @override
  void connect() => _socket.connect();

  @override
  void disconnect() => _socket.disconnect();

  @override
  void dispose() => _socket.dispose();

  @override
  void emitWithAck(
    String event,
    Map<String, Object?> payload,
    void Function(dynamic data) ack,
  ) => _socket.emitWithAck(event, payload, ack: ack);

  @override
  void off(String event) {
    if (_isManagerEvent(event)) {
      _socket.io.off(event);
    } else {
      _socket.off(event);
    }
  }

  @override
  void on(String event, void Function(dynamic data) handler) {
    if (_isManagerEvent(event)) {
      _socket.io.on(event, handler);
    } else {
      _socket.on(event, handler);
    }
  }

  bool _isManagerEvent(String event) =>
      event == 'reconnect_attempt' || event == 'reconnect_failed';
}
