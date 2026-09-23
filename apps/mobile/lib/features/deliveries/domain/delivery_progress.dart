import 'delivery.dart';

enum DeliveryStepState { completed, current, upcoming, optional }

final class DeliveryProgressStep {
  const DeliveryProgressStep({required this.status, required this.state});

  final DeliveryStatus status;
  final DeliveryStepState state;
}

const _normalFlow = [
  DeliveryStatus.pending,
  DeliveryStatus.confirmed,
  DeliveryStatus.assigned,
  DeliveryStatus.accepted,
  DeliveryStatus.pickedUp,
  DeliveryStatus.inTransit,
  DeliveryStatus.delivered,
];

List<DeliveryProgressStep> deliveryProgress(DeliveryStatus current) {
  if (current == DeliveryStatus.cancelled || current == DeliveryStatus.failed) {
    return [
      const DeliveryProgressStep(
        status: DeliveryStatus.pending,
        state: DeliveryStepState.completed,
      ),
      DeliveryProgressStep(status: current, state: DeliveryStepState.current),
    ];
  }

  final currentIndex = _normalFlow.indexOf(current);
  return [
    for (var index = 0; index < _normalFlow.length; index++)
      DeliveryProgressStep(
        status: _normalFlow[index],
        state: _stepState(index, currentIndex, current),
      ),
  ];
}

DeliveryStepState _stepState(
  int index,
  int currentIndex,
  DeliveryStatus current,
) {
  if (index == currentIndex) return DeliveryStepState.current;
  if (_normalFlow[index] == DeliveryStatus.confirmed &&
      currentIndex > _normalFlow.indexOf(DeliveryStatus.confirmed)) {
    return DeliveryStepState.optional;
  }
  return index < currentIndex
      ? DeliveryStepState.completed
      : DeliveryStepState.upcoming;
}

bool canTrackDelivery(DeliveryStatus status) =>
    status == DeliveryStatus.accepted ||
    status == DeliveryStatus.pickedUp ||
    status == DeliveryStatus.inTransit;
