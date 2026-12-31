import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import Home from './pages/Home'
import About from './pages/About'
import Roster from './pages/Roster'
import ApplyToVisit from './pages/ApplyToVisit'
import Profile from './pages/Profile'
import RosterMember from './pages/RosterMember'
import RequireRole from './components/RequireRole'
import { ANY_STAFF } from './utils/roles'
import Staff from './pages/Staff'
import Feedback from './pages/Feedback'
import StaffDashboard from './pages/StaffDashboard'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
import FilesSops from './pages/FilesSops'
import FilesLoas from './pages/FilesLoas'
import FilesTraining from './pages/FilesTraining'
import FilesPolicies from './pages/FilesPolicies'
import FilesResources from './pages/FilesResources'
import FilesAdmin from './pages/FilesAdmin'
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/roster" element={<Roster membership="home" />} />
          <Route path="/roster/home" element={<Roster membership="home" />} />
          <Route path="/roster/visiting" element={<Roster membership="visit" />} />
          <Route path="/apply" element={<ApplyToVisit />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/feedback" element={<Feedback />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
<Route path="/files" element={<FilesSops />} />
<Route path="/files/sops" element={<FilesSops />} />
<Route path="/files/loas" element={<FilesLoas />} />
<Route path="/files/training" element={<FilesTraining />} />
<Route path="/files/policies" element={<FilesPolicies />} />
<Route path="/files/resources" element={<FilesResources />} />
<Route path="/files/admin" element={<RequireRole role="TA"><FilesAdmin /></RequireRole>} />
          <Route
            path="/roster/member/:cid"
            element={
              <RequireRole role="INS">
                <RosterMember />
              </RequireRole>
            }
          />
          <Route
  path="/staff-dashboard"
  element={
    <RequireRole role={ANY_STAFF}>
      <StaffDashboard />
    </RequireRole>
  }
/>
        </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App