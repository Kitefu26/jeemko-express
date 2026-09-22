import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminAssignDriverScreen, AdminClientsScreen, AdminDashboard, AdminDeliveriesScreen, AdminDriversScreen, AdminNotFound } from './admin';
import { ClientDeliveredScreen, ClientDeliveriesScreen, ClientDeliveryDetailScreen, ClientHomeScreen, ClientLoginScreen, ClientNotificationsScreen, ClientProfileScreen, ClientQuoteScreen, ClientRegisterScreen, ClientSplashScreen, ClientSuccessScreen, ClientTrackingScreen, ClientWelcomeScreen, DeliveryConfirmationScreen, NewDeliveryScreen } from './client';
import { DriverActiveDeliveryScreen, DriverAssignedDeliveryScreen, DriverCoursesScreen, DriverDeliveredScreen, DriverLoginScreen, DriverNotificationsScreen, DriverProfileScreen } from './driver';
import { Showcase } from './showcase';

export default function App() {
  return <Routes>
    <Route path="/" element={<Navigate to="/showcase" replace />} />
    <Route path="/showcase" element={<Showcase />} />
    <Route path="/client/splash" element={<ClientSplashScreen />} />
    <Route path="/client/welcome" element={<ClientWelcomeScreen />} />
    <Route path="/client/register" element={<ClientRegisterScreen />} />
    <Route path="/client/login" element={<ClientLoginScreen />} />
    <Route path="/client/home" element={<ClientHomeScreen />} />
    <Route path="/client/new-delivery" element={<NewDeliveryScreen />} />
    <Route path="/client/quote" element={<ClientQuoteScreen />} />
    <Route path="/client/confirmation" element={<DeliveryConfirmationScreen />} />
    <Route path="/client/success" element={<ClientSuccessScreen />} />
    <Route path="/client/deliveries" element={<ClientDeliveriesScreen />} />
    <Route path="/client/deliveries/:id" element={<ClientDeliveryDetailScreen />} />
    <Route path="/client/tracking" element={<ClientTrackingScreen />} />
    <Route path="/client/delivered" element={<ClientDeliveredScreen />} />
    <Route path="/client/notifications" element={<ClientNotificationsScreen />} />
    <Route path="/client/profile" element={<ClientProfileScreen />} />
    <Route path="/driver/login" element={<DriverLoginScreen />} />
    <Route path="/driver/courses" element={<DriverCoursesScreen />} />
    <Route path="/driver/assigned" element={<DriverAssignedDeliveryScreen />} />
    <Route path="/driver/active" element={<DriverActiveDeliveryScreen />} />
    <Route path="/driver/delivered" element={<DriverDeliveredScreen />} />
    <Route path="/driver/notifications" element={<DriverNotificationsScreen />} />
    <Route path="/driver/profile" element={<DriverProfileScreen />} />
    <Route path="/admin" element={<AdminDashboard />} />
    <Route path="/admin/deliveries" element={<AdminDeliveriesScreen />} />
    <Route path="/admin/assign" element={<AdminAssignDriverScreen />} />
    <Route path="/admin/drivers" element={<AdminDriversScreen />} />
    <Route path="/admin/clients" element={<AdminClientsScreen />} />
    <Route path="*" element={<AdminNotFound />} />
  </Routes>;
}
