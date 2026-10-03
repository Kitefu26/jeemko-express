import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/errors/api_exception.dart';
import '../../data/auth_repository.dart';
import '../../domain/otp_auth.dart';
import 'auth_controller.dart';

final otpFlowControllerProvider =
    NotifierProvider<OtpFlowController, OtpFlowState>(OtpFlowController.new);

enum OtpFlowStatus { idle, requesting, verifying, resending, completing }

enum OtpVerificationDestination { authenticated, completeProfile }

final class OtpFlowState {
  const OtpFlowState({
    this.status = OtpFlowStatus.idle,
    this.phone,
    this.registrationToken,
    this.secondsUntilResend = 0,
    this.errorMessage,
  });

  final OtpFlowStatus status;
  final String? phone;
  final String? registrationToken;
  final int secondsUntilResend;
  final String? errorMessage;

  bool get isBusy => status != OtpFlowStatus.idle;
  bool get canResend => phone != null && secondsUntilResend == 0 && !isBusy;

  OtpFlowState copyWith({
    OtpFlowStatus? status,
    String? phone,
    String? registrationToken,
    int? secondsUntilResend,
    String? errorMessage,
    bool clearRegistrationToken = false,
    bool clearError = false,
  }) {
    return OtpFlowState(
      status: status ?? this.status,
      phone: phone ?? this.phone,
      registrationToken: clearRegistrationToken
          ? null
          : registrationToken ?? this.registrationToken,
      secondsUntilResend: secondsUntilResend ?? this.secondsUntilResend,
      errorMessage: clearError ? null : errorMessage ?? this.errorMessage,
    );
  }
}

final class OtpFlowController extends Notifier<OtpFlowState> {
  Timer? _resendTimer;
  late final AuthRepository _repository;

  @override
  OtpFlowState build() {
    _repository = ref.read(authRepositoryProvider);
    ref.onDispose(() => _resendTimer?.cancel());
    return const OtpFlowState();
  }

  Future<bool> requestOtp(String phone) async {
    if (state.isBusy) return false;
    state = state.copyWith(
      status: OtpFlowStatus.requesting,
      clearError: true,
      clearRegistrationToken: true,
    );
    try {
      final result = await _repository.requestOtp(phone: phone);
      state = OtpFlowState(phone: phone);
      _startCountdown(result.resendAfterSeconds);
      return true;
    } catch (error) {
      state = OtpFlowState(errorMessage: otpErrorMessage(error));
      return false;
    }
  }

  Future<OtpVerificationDestination?> verifyOtp(String code) async {
    final phone = state.phone;
    if (phone == null || state.isBusy) return null;
    state = state.copyWith(status: OtpFlowStatus.verifying, clearError: true);
    try {
      final result = await _repository.verifyOtp(phone: phone, code: code);
      switch (result) {
        case ExistingOtpSession(:final session):
          _resendTimer?.cancel();
          state = const OtpFlowState();
          ref
              .read(authControllerProvider.notifier)
              .establishSession(session.user);
          return OtpVerificationDestination.authenticated;
        case OtpProfileRequired(:final registrationToken):
          state = state.copyWith(
            status: OtpFlowStatus.idle,
            registrationToken: registrationToken,
            clearError: true,
          );
          return OtpVerificationDestination.completeProfile;
      }
    } catch (error) {
      state = state.copyWith(
        status: OtpFlowStatus.idle,
        errorMessage: otpErrorMessage(error),
      );
      return null;
    }
  }

  Future<bool> resendOtp() async {
    final phone = state.phone;
    if (phone == null || !state.canResend) return false;
    state = state.copyWith(
      status: OtpFlowStatus.resending,
      clearError: true,
      clearRegistrationToken: true,
    );
    try {
      final result = await _repository.requestOtp(phone: phone);
      state = state.copyWith(status: OtpFlowStatus.idle, clearError: true);
      _startCountdown(result.resendAfterSeconds);
      return true;
    } catch (error) {
      state = state.copyWith(
        status: OtpFlowStatus.idle,
        errorMessage: otpErrorMessage(error),
      );
      return false;
    }
  }

  Future<bool> completeProfile({
    required String firstName,
    required String lastName,
    String? email,
  }) async {
    final registrationToken = state.registrationToken;
    if (registrationToken == null || state.isBusy) return false;
    state = state.copyWith(status: OtpFlowStatus.completing, clearError: true);
    try {
      final user = await _repository.completeOtpRegistration(
        registrationToken: registrationToken,
        firstName: firstName,
        lastName: lastName,
        email: email,
      );
      _resendTimer?.cancel();
      state = const OtpFlowState();
      ref.read(authControllerProvider.notifier).establishSession(user);
      return true;
    } catch (error) {
      state = state.copyWith(
        status: OtpFlowStatus.idle,
        errorMessage: otpErrorMessage(error),
      );
      return false;
    }
  }

  void reset() {
    _resendTimer?.cancel();
    state = const OtpFlowState();
  }

  void clearError() {
    if (state.errorMessage != null) state = state.copyWith(clearError: true);
  }

  void _startCountdown(int seconds) {
    _resendTimer?.cancel();
    state = state.copyWith(secondsUntilResend: seconds);
    _resendTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      final remaining = state.secondsUntilResend - 1;
      if (remaining <= 0) {
        timer.cancel();
        state = state.copyWith(secondsUntilResend: 0);
      } else {
        state = state.copyWith(secondsUntilResend: remaining);
      }
    });
  }
}

String otpErrorMessage(Object error) {
  final apiError = error is DioException && error.error is ApiException
      ? error.error! as ApiException
      : error is ApiException
      ? error
      : null;
  return switch (apiError?.statusCode) {
    400 => 'V\u00e9rifiez les informations saisies.',
    401 => 'Ce code est invalide ou a expir\u00e9.',
    403 => 'Ce compte ne peut pas se connecter.',
    409 => 'Un compte utilise d\u00e9j\u00e0 ces informations.',
    429 => 'Trop de demandes. Patientez avant de r\u00e9essayer.',
    final _ when apiError is NetworkException =>
      'Impossible de contacter le serveur.',
    final code when code != null && code >= 500 =>
      'Le service est temporairement indisponible.',
    _ => 'Une erreur inattendue est survenue.',
  };
}
