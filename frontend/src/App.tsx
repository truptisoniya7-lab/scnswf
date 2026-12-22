import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import ScrollToTop from './components/ScrollToTop'
import { RequireAuth } from './routes/RequireAuth'
import { RequireRole } from './routes/RequireRole'

// Pages — lazy loaded
import { lazy, Suspense } from 'react'

const Home           = lazy(() => import('./pages/Home'))
const About          = lazy(() => import('./pages/About'))
const Programs       = lazy(() => import('./pages/Programs'))
const ProgramDetail  = lazy(() => import('./pages/ProgramDetail'))
const Impact         = lazy(() => import('./pages/Impact'))
const GetInvolved    = lazy(() => import('./pages/GetInvolved'))
const Volunteer      = lazy(() => import('./pages/Volunteer'))
const Internship     = lazy(() => import('./pages/Internship'))
const Partnerships   = lazy(() => import('./pages/Partnerships'))
const Donate         = lazy(() => import('./pages/Donate'))
const Gallery        = lazy(() => import('./pages/Gallery'))
const Stories        = lazy(() => import('./pages/Stories'))
const Contact        = lazy(() => import('./pages/Contact'))
const PrivacyPolicy  = lazy(() => import('./pages/legal/PrivacyPolicy'))
const Terms          = lazy(() => import('./pages/legal/Terms'))
const RefundPolicy   = lazy(() => import('./pages/legal/RefundPolicy'))
const Disclaimer     = lazy(() => import('./pages/legal/Disclaimer'))
const DesignSystem   = lazy(() => import('./pages/DesignSystem'))
const LoginPage      = lazy(() => import('./pages/Login/LoginPage'))
const RegisterPage   = lazy(() => import('./pages/Register/RegisterPage'))
const PortalLayout   = lazy(() => import('./portal/PortalLayout'))
const NotFound       = lazy(() => import('./pages/NotFound'))

// Admin pages — lazy loaded
const AdminLayout      = lazy(() => import('./admin/AdminLayout'))
const DashboardPage    = lazy(() => import('./admin/pages/Dashboard/DashboardPage'))
const UsersPage        = lazy(() => import('./admin/pages/Users/UsersPage'))
const ApplicationsPage = lazy(() => import('./admin/pages/Applications/ApplicationsPage'))
const PartnershipRequestsPage = lazy(() => import('./admin/pages/PartnershipRequests/PartnershipRequestsPage'))
const ContactMessagesPage = lazy(() => import('./admin/pages/ContactMessages/ContactMessagesPage'))
const DonationsPage    = lazy(() => import('./admin/pages/Donations/DonationsPage'))
const ContentPage      = lazy(() => import('./admin/pages/Content/ContentPage'))
const AuditLogPage     = lazy(() => import('./admin/pages/AuditLog/AuditLogPage'))
const SettingsPage     = lazy(() => import('./admin/pages/Settings/SettingsPage'))

function PageLoader() {
  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
        <div style={{ width: 48, height: 48, border: '3px solid #e0e0e0', borderTopColor: '#279490', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>Loading…</p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Standalone passwordless auth routes */}
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/signup"   element={<Navigate to="/register" replace />} />

          {/* User & Volunteer Portal (Standalone layout matching reference design) */}
          <Route path="/portal"    element={<RequireAuth><PortalLayout /></RequireAuth>} />
          <Route path="/profile"   element={<RequireAuth><PortalLayout /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuth><PortalLayout /></RequireAuth>} />

          {/* Admin Management Portal (Protected by RequireRole with dark green theme) */}
          <Route
            path="/admin"
            element={
              <RequireRole allowedRoles={['staff', 'superadmin', 'admin', 'super_admin', 'content_editor', 'applications_reviewer']}>
                <AdminLayout />
              </RequireRole>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="applications" element={<ApplicationsPage />} />
            <Route path="partnership-requests" element={<RequireRole allowedRoles={['staff', 'superadmin', 'admin', 'super_admin', 'applications_reviewer']}><PartnershipRequestsPage /></RequireRole>} />
            <Route path="contact-messages" element={<ContactMessagesPage />} />
            <Route path="donations" element={<DonationsPage />} />
            <Route path="content" element={<ContentPage />} />
            <Route
              path="audit"
              element={
                <RequireRole allowedRoles={['superadmin', 'super_admin']}>
                  <AuditLogPage />
                </RequireRole>
              }
            />
            <Route
              path="settings"
              element={
                <RequireRole allowedRoles={['superadmin', 'super_admin']}>
                  <SettingsPage />
                </RequireRole>
              }
            />
          </Route>

          <Route element={<PublicLayout />}>
            <Route path="/"                index element={<Home />} />
            <Route path="/about"                  element={<About />} />
            <Route path="/programs"               element={<Programs />} />
            <Route path="/programs/:slug"         element={<ProgramDetail />} />
            <Route path="/impact"                 element={<Impact />} />
            <Route path="/get-involved"           element={<GetInvolved />} />
            <Route path="/get-involved/volunteer" element={<Volunteer />} />
            <Route path="/volunteer"              element={<Volunteer />} />
            <Route path="/get-involved/internship"element={<Internship />} />
            <Route path="/internship"             element={<Internship />} />
            <Route path="/get-involved/partner"   element={<Partnerships />} />
            <Route path="/partnerships"           element={<Partnerships />} />
            <Route path="/partner"                element={<Partnerships />} />
            <Route path="/donate"                 element={<Donate />} />
            <Route path="/gallery"                element={<Gallery />} />
            <Route path="/stories"                element={<Stories />} />
            <Route path="/stories/:slug"          element={<Navigate to="/stories" replace />} />
            <Route path="/contact"                element={<Contact />} />
            <Route path="/privacy-policy"         element={<PrivacyPolicy />} />
            <Route path="/terms"                  element={<Terms />} />
            <Route path="/refund-policy"          element={<RefundPolicy />} />
            <Route path="/disclaimer"             element={<Disclaimer />} />
            <Route path="/design-system"          element={<DesignSystem />} />
            <Route path="*"                       element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
