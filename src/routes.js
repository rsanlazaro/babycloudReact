import React from 'react'

const Dashboard = React.lazy(() => import('./views/dashboard/Dashboard'))

// Profile 
const Profile = React.lazy(() => import('./views/pages/profile/Profile'))

// Activity History
const ActivityHistory = React.lazy(() => import('./views/pages/activityHistory/ActivityHistory'))

// Progestor 
const Admin = React.lazy(() => import('./views/babysite/progestor/Admin'))
const Reports = React.lazy(() => import('./views/babysite/progestor/Reports'))
const MedicalReport = React.lazy(() => import('./views/babysite/progestor/MedicalReport'))
const ItineraryBabymedic = React.lazy(() => import('./views/babysite/progestor/ItineraryBabymedic'))
const InvoiceBabymedic = React.lazy(() => import('./views/babysite/progestor/InvoiceBabymedic'))
const InvoiceTravelmedicalcare = React.lazy(() => import('./views/babysite/progestor/InvoiceTravelmedicalcare'))
const InvoiceNexatravel = React.lazy(() => import('./views/babysite/progestor/InvoiceNexatravel'))
const Bills = React.lazy(() => import('./views/babysite/progestor/Bills'))
const Users = React.lazy(() => import('./views/babysite/progestor/Users'))
const Guests = React.lazy(() => import('./views/babysite/progestor/Guests'))
const Roles = React.lazy(() => import('./views/babysite/progestor/Roles'))
const AccessRoles = React.lazy(() => import('./views/babysite/progestor/AccessRoles'))
const Registers = React.lazy(() => import('./views/babysite/progestor/Registers'))
const RegisterForm = React.lazy(() => import('./views/babysite/progestor/RegisterForm'))
const PaymentsGest = React.lazy(() => import('./views/babysite/progestor/PaymentsGest'))
const PaymentsGestForm = React.lazy(() => import('./views/babysite/progestor/PaymentsGestForm'))
const LegalDocs = React.lazy(() => import('./views/babysite/progestor/LegalDocs'))
const CloudIPS_List     = React.lazy(() => import('./views/babysite/babycloud/CloudIPS_List'))
const CloudIPS_Register = React.lazy(() => import('./views/babysite/babycloud/CloudIPS_Register'))
const GuestHome = React.lazy(() => import('./views/babycloud/GuestHome'))
const ReclutaHome = React.lazy(() => import('./views/babycloud/ReclutaHome'))
const CloudIPS_RegisterView = React.lazy(() => import('./views/babycloud/CloudIPS_RegisterView'))

// Babysite
const sortGes = React.lazy(() => import('./views/babysite/babysite/SortGes'))
const sortGesList = React.lazy(() => import('./views/babysite/babysite/SortGesList'))
const segurosList = React.lazy(() => import('./views/babysite/babysite/SegurosList'))
const programas = React.lazy(() => import('./views/babysite/babysite/Programas'))
const sortIpList = React.lazy(() => import('./views/babysite/babysite/SortIPList'))
const sortIp = React.lazy(() => import('./views/babysite/babysite/SortIP'))

// Notas
const ListadoNotas = React.lazy(() => import('./views/babysite/progestor/ListadoNotas'))

const routes = [
  { path: '/', exact: true, name: 'Home' },
  { path: '/dashboard', name: 'Dashboard', element: Dashboard },
  { path: '/profile', name: 'Profile', element: Profile },
  { path: '/registers', name: 'Registers', element: Registers, requiresBillsAuth: true },
  { path: '/registers/registerForm', name: 'New Register', element: RegisterForm, requiresBillsAuth: true },
  { path: '/registers/registerForm/:id', name: 'Edit Register', element: RegisterForm, requiresBillsAuth: true },
  // Esquemas de pagos — now under Baby site; the old /progestor addresses keep working
  { path: '/babysite/payments-gest', name: 'PaymentsGest', element: PaymentsGest },
  { path: '/babysite/payments-gest/form', name: 'PaymentsGestForm', element: PaymentsGestForm },
  { path: '/babysite/payments-gest/form/:id', name: 'PaymentsGestForm', element: PaymentsGestForm },
  { path: '/progestor/payments-gest', name: 'PaymentsGest', element: PaymentsGest },
  { path: '/progestor/payments-gest/form', name: 'PaymentsGestForm', element: PaymentsGestForm },
  { path: '/progestor/payments-gest/form/:id', name: 'PaymentsGestForm', element: PaymentsGestForm },
  { path: '/activity-history', name: 'ActivityHistory', element: ActivityHistory },
  { path: '/progestor/admin', name: 'Admin', element: Admin },
  { path: '/progestor/admin/reports', name: 'Reports', element: Reports },
  { path: '/progestor/admin/reports/medical', name: 'MedicalReport', element: MedicalReport },
  { path: '/progestor/admin/reports/itinerary-babymedic', name: 'ItineraryBabymedic', element: ItineraryBabymedic },
  { path: '/progestor/admin/bills/babymedic', name: 'InvoiceBabymedic', element: InvoiceBabymedic },
  { path: '/progestor/admin/bills/nexatravel', name: 'InvoiceNexatravel', element: InvoiceNexatravel },
  { path: '/progestor/admin/bills/travelmedicalcare', name: 'InvoiceTravelmedicalcare', element: InvoiceTravelmedicalcare },
  { path: '/progestor/admin/bills', name: 'Bills', element: Bills },
  { path: '/progestor/admin/legal-docs', name: 'LegalDocs', element: LegalDocs },
  { path: '/progestor/users', name: 'Users', element: Users },
  { path: '/progestor/guests', name: 'Guests', element: Guests },
  { path: '/progestor/users/:id/roles', name: 'Roles', element: Roles },
  { path: '/progestor/users/roles', name: 'AccessRoles', element: AccessRoles },
  { path: '/babysite/sortGes', name: 'sortGesList', element: sortGesList },
  { path: '/babysite/sortGes/:id', name: 'sortGes', element: sortGes },
  { path: '/babysite/seguros', name: 'segurosList', element: segurosList },
  { path: '/babysite/programas', name: 'programas', element: programas },
  { path: '/babysite/ips', name: 'sortIpList', element: sortIpList },
  { path: '/babysite/ips/:id', name: 'sortIp', element: sortIp },
  { path: '/babycloud/cloud-ips', name: 'CloudIPS_List', element: CloudIPS_List },
  { path: '/babycloud/cloud-ips/register/:id', name: 'CloudIPS_Register', element: CloudIPS_Register },
  { path: '/babycloud/cloud-ips/register/view/:id', name: 'CloudIPS_RegisterView', element: CloudIPS_RegisterView },
  { path: '/babycloud/cloud-ips/preview/:id', name: 'CloudIPS_RegisterView', element: CloudIPS_RegisterView },
  { path: '/babycloud/inicio', name: 'Inicio', element: GuestHome },   // IP guests' home
  { path: '/babycloud/recluta', name: 'Registro', element: ReclutaHome },   // Recluta guests' home (form)
  { path: '/progestor/notes', name: 'ListadoNotas', element: ListadoNotas },
]

export default routes