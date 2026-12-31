import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Slide, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  DuozaToastCloseButton,
  DuozaToastIcon,
} from './components/DuozaToast';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ScrollToTop from './components/ScrollToTop';
import { UnreadProvider } from './context/UnreadProvider';
import AdminDashboard from './pages/AdminDashboard';
import Chat from './pages/Chat';
import ExploreAll from './pages/ExploreAll';
import Home from './pages/Home';
import Login from './pages/Login';
import Matches from './pages/Matches';
import Pricing from './pages/Pricing';
import Profile from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import SearchUsers from './pages/SearchUsers';
import Settings from './pages/Settings';
import Signup from './pages/Signup';
import SwipeDeck from './pages/SwipeDeck';

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <UnreadProvider>
        <div className="min-h-screen flex flex-col bg-[#FFF9F6] text-[#29202B]">
          <Navbar />
          <ToastContainer
            position="top-right"
            theme="light"
            transition={Slide}
            autoClose={4000}
            hideProgressBar={false}
            newestOnTop
            limit={3}
            closeOnClick={false}
            pauseOnHover
            draggable
            className="duoza-toast-container"
            toastClassName={(ctx) =>
              `${ctx?.defaultClassName || 'Toastify__toast'} duoza-toast duoza-toast--${ctx?.type || 'default'}`
            }
            progressClassName="duoza-toast-progress"
            icon={({ type }) => <DuozaToastIcon type={type} />}
            closeButton={DuozaToastCloseButton}
          />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/discover" element={<SwipeDeck />} />
              <Route path="/discover/all" element={<ExploreAll />} />
              <Route path="/search" element={<SearchUsers />} />
              <Route path="/matches" element={<Matches />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/chat/:matchId" element={<Chat />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/login" element={<AdminDashboard />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/profile/:userId" element={<PublicProfile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </UnreadProvider>
    </BrowserRouter>
  );
}

export default App;
