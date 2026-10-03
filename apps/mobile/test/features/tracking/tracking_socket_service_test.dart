import 'package:flutter_test/flutter_test.dart';
import 'package:jeemko_express/features/tracking/data/tracking_socket_service.dart';

void main() {
  group('TrackingSocketService', () {
    test(
      'uses the current token, joins and applies the join ACK location',
      () async {
        final harness = _Harness();
        harness.client.acks['tracking:join'] = {
          'joined': true,
          'deliveryId': _deliveryId,
          'location': _locationA,
        };
        final events = <TrackingSocketEvent>[];
        final subscription = harness.service.events.listen(events.add);

        await harness.service.start(_deliveryId);

        expect(await harness.factory.tokenProvider!(), 'access-token');
        expect(harness.factory.baseUrl, 'http://localhost:3000');
        expect(harness.client.listenerCount('tracking:location'), 1);
        expect(harness.client.emitted.single.event, 'tracking:join');
        expect(harness.client.emitted.single.payload, {
          'deliveryId': _deliveryId,
        });
        expect(
          events.whereType<TrackingLocationReceived>().single.location.latitude,
          14.7167,
        );
        expect(
          events.whereType<TrackingConnectionChanged>().last.status,
          TrackingRealtimeStatus.live,
        );

        await harness.service.dispose();
        await subscription.cancel();
      },
    );

    test('forwards several valid tracking:location events in order', () async {
      final harness = _Harness()..joinSuccessfully();
      final locations = <TrackingLocationReceived>[];
      final subscription = harness.service.events.listen((event) {
        if (event is TrackingLocationReceived) locations.add(event);
      });
      await harness.service.start(_deliveryId);

      harness.client.fire('tracking:location', {
        'deliveryId': _deliveryId,
        ..._locationA,
      });
      harness.client.fire('tracking:location', {
        'deliveryId': _deliveryId,
        ..._locationB,
      });

      expect(locations.map((event) => event.location.latitude), [
        14.7167,
        14.72,
      ]);
      await harness.service.dispose();
      await subscription.cancel();
    });

    test(
      'tracking:ended leaves, disconnects and ignores later positions',
      () async {
        final harness = _Harness()..joinSuccessfully();
        final events = <TrackingSocketEvent>[];
        final subscription = harness.service.events.listen(events.add);
        await harness.service.start(_deliveryId);

        harness.client.fire('tracking:ended', {
          'deliveryId': _deliveryId,
          'status': 'DELIVERED',
        });
        harness.client.fire('tracking:location', {
          'deliveryId': _deliveryId,
          ..._locationB,
        });
        harness.client.fireConnect();

        expect(events.whereType<TrackingEndedReceived>(), hasLength(1));
        expect(events.whereType<TrackingLocationReceived>(), isEmpty);
        expect(harness.client.emitted.last.event, 'tracking:leave');
        expect(
          harness.client.emitted.where((item) => item.event == 'tracking:join'),
          hasLength(1),
        );
        expect(harness.client.disconnectCalls, 1);
        await harness.service.dispose();
        await subscription.cancel();
      },
    );

    test('dispose sends leave and removes every listener', () async {
      final harness = _Harness()..joinSuccessfully();
      await harness.service.start(_deliveryId);

      await harness.service.dispose();

      expect(harness.client.emitted.last.event, 'tracking:leave');
      expect(harness.client.listenerCount('tracking:location'), 0);
      expect(harness.client.listenerCount('tracking:ended'), 0);
      expect(harness.client.disposeCalls, 1);
    });

    test(
      'start is idempotent and never duplicates listeners or joins',
      () async {
        final harness = _Harness()..joinSuccessfully();

        await harness.service.start(_deliveryId);
        await harness.service.start(_deliveryId);

        expect(harness.factory.createCalls, 1);
        expect(harness.client.listenerCount('tracking:location'), 1);
        expect(
          harness.client.emitted.where((item) => item.event == 'tracking:join'),
          hasLength(1),
        );
        await harness.service.dispose();
      },
    );

    test('a reconnect rejoins the room exactly once', () async {
      final harness = _Harness()..joinSuccessfully();
      await harness.service.start(_deliveryId);

      harness.client.fireDisconnect();
      harness.client.fireConnect();

      expect(
        harness.client.emitted.where((item) => item.event == 'tracking:join'),
        hasLength(2),
      );
      await harness.service.dispose();
    });

    test(
      'pause leaves and resume reconnects without duplicate listeners',
      () async {
        final harness = _Harness()..joinSuccessfully();
        await harness.service.start(_deliveryId);

        await harness.service.pause();
        await harness.service.pause();
        expect(
          harness.client.emitted.where(
            (item) => item.event == 'tracking:leave',
          ),
          hasLength(1),
        );
        expect(harness.client.disconnectCalls, 1);

        await harness.service.resume();
        await harness.service.resume();
        expect(harness.client.connectCalls, 2);
        expect(
          harness.client.emitted.where((item) => item.event == 'tracking:join'),
          hasLength(2),
        );
        expect(harness.client.listenerCount('tracking:location'), 1);
        await harness.service.dispose();
      },
    );

    test(
      'an auth connect error refreshes once without a reconnect loop',
      () async {
        var refreshCalls = 0;
        final harness = _Harness(
          autoConnectEvent: false,
          refreshAccessToken: () async {
            refreshCalls++;
            return 'fresh-token';
          },
        );
        await harness.service.start(_deliveryId);

        harness.client.fire(
          'connect_error',
          'Connexion WebSocket non autorisée',
        );
        await Future<void>.delayed(Duration.zero);
        harness.client.fire(
          'connect_error',
          'Connexion WebSocket non autorisée',
        );
        await Future<void>.delayed(Duration.zero);

        expect(refreshCalls, 1);
        expect(harness.client.connectCalls, 2);
        await harness.service.dispose();
      },
    );

    test(
      'a network socket error reports unavailable without throwing',
      () async {
        final harness = _Harness(autoConnectEvent: false);
        final statuses = <TrackingRealtimeStatus>[];
        final subscription = harness.service.events.listen((event) {
          if (event is TrackingConnectionChanged) statuses.add(event.status);
        });
        await harness.service.start(_deliveryId);

        harness.client.fire('connect_error', 'network down');

        expect(statuses.last, TrackingRealtimeStatus.unavailable);
        await harness.service.dispose();
        await subscription.cancel();
      },
    );

    test('a non-owner join exception exposes backend 404', () async {
      final harness = _Harness()..joinSuccessfully();
      final rejected = <TrackingJoinRejected>[];
      final subscription = harness.service.events.listen((event) {
        if (event is TrackingJoinRejected) rejected.add(event);
      });
      await harness.service.start(_deliveryId);

      harness.client.fire('exception', {
        'status': 'error',
        'message': {'statusCode': 404, 'message': 'Livraison introuvable'},
      });

      expect(rejected.single.statusCode, 404);
      expect(rejected.single.message, 'Livraison introuvable');
      await harness.service.dispose();
      await subscription.cancel();
    });
  });
}

const _deliveryId = '40000000-0000-4000-8000-000000000001';
const _locationA = {
  'latitude': 14.7167,
  'longitude': -17.4677,
  'recordedAt': '2026-10-02T10:00:00.000Z',
};
const _locationB = {
  'latitude': 14.72,
  'longitude': -17.47,
  'recordedAt': '2026-10-02T10:05:00.000Z',
};

final class _Harness {
  _Harness({
    bool autoConnectEvent = true,
    Future<String> Function()? refreshAccessToken,
  }) : client = _FakeSocketClient(autoConnectEvent: autoConnectEvent),
       factory = _FakeSocketFactory() {
    factory.client = client;
    service = TrackingSocketService(
      baseUrl: 'http://localhost:3000',
      tokenProvider: () async => 'access-token',
      refreshAccessToken: refreshAccessToken ?? () async => 'fresh-token',
      clientFactory: factory,
    );
  }

  final _FakeSocketClient client;
  final _FakeSocketFactory factory;
  late final TrackingSocketService service;

  void joinSuccessfully() {
    client.acks['tracking:join'] = {
      'joined': true,
      'deliveryId': _deliveryId,
      'location': null,
    };
  }
}

final class _FakeSocketFactory implements TrackingSocketClientFactory {
  late _FakeSocketClient client;
  String? baseUrl;
  Future<String?> Function()? tokenProvider;
  int createCalls = 0;

  @override
  TrackingSocketClient create({
    required String baseUrl,
    required Future<String?> Function() tokenProvider,
  }) {
    createCalls++;
    this.baseUrl = baseUrl;
    this.tokenProvider = tokenProvider;
    return client;
  }
}

final class _FakeSocketClient implements TrackingSocketClient {
  _FakeSocketClient({required this.autoConnectEvent});

  final bool autoConnectEvent;
  final Map<String, List<void Function(dynamic)>> _listeners = {};
  final Map<String, dynamic> acks = {};
  final List<_Emission> emitted = [];
  int connectCalls = 0;
  int disconnectCalls = 0;
  int disposeCalls = 0;

  @override
  bool connected = false;

  int listenerCount(String event) => _listeners[event]?.length ?? 0;

  void fire(String event, dynamic data) {
    for (final listener in List.of(_listeners[event] ?? const [])) {
      listener(data);
    }
  }

  void fireConnect() {
    connected = true;
    fire('connect', null);
  }

  void fireDisconnect() {
    connected = false;
    fire('disconnect', 'transport close');
  }

  @override
  void connect() {
    connectCalls++;
    if (autoConnectEvent) fireConnect();
  }

  @override
  void disconnect() {
    disconnectCalls++;
    fireDisconnect();
  }

  @override
  void dispose() {
    disposeCalls++;
    connected = false;
    _listeners.clear();
  }

  @override
  void emitWithAck(
    String event,
    Map<String, Object?> payload,
    void Function(dynamic data) ack,
  ) {
    emitted.add(_Emission(event, payload));
    if (acks.containsKey(event)) ack(acks[event]);
  }

  @override
  void off(String event) => _listeners.remove(event);

  @override
  void on(String event, void Function(dynamic data) handler) =>
      _listeners.putIfAbsent(event, () => []).add(handler);
}

final class _Emission {
  const _Emission(this.event, this.payload);

  final String event;
  final Map<String, Object?> payload;
}
