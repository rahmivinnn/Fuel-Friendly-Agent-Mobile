import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import NotFound from "@/pages/not-found";

import { SplashScreen } from "@/pages/SplashScreen";
import { Onboarding } from "@/pages/Onboarding";
import { AuthLanding } from "@/pages/AuthLanding";
import { Login } from "@/pages/Login";
import { Register } from "@/pages/Register";
import { RegisterStep2 } from "@/pages/RegisterStep2";
import { ForgetPassword } from "@/pages/ForgetPassword";
import { VerifyCode } from "@/pages/VerifyCode";
import { ResetPassword } from "@/pages/ResetPassword";
import { PasswordResetSuccess } from "@/pages/PasswordResetSuccess";
import { NewHome } from "@/pages/NewHome";
import { RealHome } from "@/pages/RealHome";
import { RealMyOrders } from "@/pages/RealMyOrders";
import { StationDetails } from "@/pages/StationDetails";
import { Reviews } from "@/pages/Reviews";
import { RatingAndReviews } from "@/pages/RatingAndReviews";
import { FuelFriendProfile } from "@/pages/FuelFriendProfile";
import { Checkout } from "@/pages/Checkout";
import { OrderSummary } from "@/pages/OrderSummary";
import { PaymentCreditCard } from "@/pages/PaymentCreditCard";
import { PaymentPaypal } from "@/pages/PaymentPaypal";
import { PaymentDone } from "@/pages/PaymentDone";
import { TrackOrder } from "@/pages/TrackOrder";
import { TrackOrderFull } from "@/pages/TrackOrderFull";
import { RateOrder } from "@/pages/RateOrder";
import { CallInterface } from "@/pages/CallInterface";
import { Message } from "@/pages/Message";
import { AgentHome } from "@/pages/AgentHome";
import { TrackCustomer } from "@/pages/TrackCustomer";
import { AllOrders } from "@/pages/AllOrders";
import { AgentWallet } from "@/pages/AgentWallet";
import { EnhancedProfile } from "@/pages/EnhancedProfile";
import { ManagePassword } from "@/pages/ManagePassword";
import { ManageCards } from "@/pages/ManageCards";
import { FaceVerification } from "@/pages/FaceVerification";
import { NewCard } from "@/pages/NewCard";
import { MyOrders } from "@/pages/MyOrders";
import { Profile } from "@/pages/Profile";
import { Settings } from "@/pages/Settings";
import { FuelTracking } from "@/pages/FuelTracking";
import { DeleteAccount } from "@/pages/DeleteAccount";
import { NotificationSettings } from "@/pages/NotificationSettings";
import { SupportHelp } from "@/pages/SupportHelp";
import { AuthTest } from "@/pages/AuthTest";

function Router() {
  return (
    <Switch>
      {/* App Flow */}
      <Route path="/" component={AgentHome} />
      <Route path="/splash" component={SplashScreen} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/auth" component={AuthLanding} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/register-step2" component={RegisterStep2} />
      <Route path="/forget-password" component={ForgetPassword} />
      <Route path="/verify-code" component={VerifyCode} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/password-reset-success" component={PasswordResetSuccess} />
      
      {/* Main App */}
      <Route path="/home" component={AgentHome} />
      <Route path="/agent-home" component={AgentHome} />
      <Route path="/real-home" component={RealHome} />
      <Route path="/station-details" component={StationDetails} />
      <Route path="/reviews" component={Reviews} />
      <Route path="/rating-reviews" component={RatingAndReviews} />
      <Route path="/fuel-friend-profile" component={FuelFriendProfile} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/order-summary" component={OrderSummary} />
      <Route path="/payment-credit-card" component={PaymentCreditCard} />
      <Route path="/payment-paypal" component={PaymentPaypal} />
      <Route path="/payment-done" component={PaymentDone} />
      <Route path="/track-order" component={TrackOrder} />
      <Route path="/track-order/:orderId" component={TrackOrder} />
      <Route path="/track-order-full" component={TrackOrderFull} />
      <Route path="/rate-order/:orderId" component={RateOrder} />
      <Route path="/call" component={CallInterface} />
      <Route path="/message" component={Message} />
      <Route path="/agent-waiting" component={AgentHome} />
      <Route path="/agent-home" component={AgentHome} />
      <Route path="/agent-orders" component={AllOrders} />
      <Route path="/track-customer/:orderId" component={TrackCustomer} />
      <Route path="/agent-wallet" component={AgentWallet} />
      <Route path="/face-verification" component={FaceVerification} />
      <Route path="/enhanced-profile" component={EnhancedProfile} />
      <Route path="/manage-password" component={ManagePassword} />
      <Route path="/manage-cards" component={ManageCards} />
      <Route path="/new-card" component={NewCard} />
      <Route path="/my-orders" component={MyOrders} />
      <Route path="/real-my-orders" component={RealMyOrders} />
      <Route path="/profile" component={Profile} />
      <Route path="/settings" component={Settings} />
      <Route path="/fuel-tracking" component={FuelTracking} />
      <Route path="/delete-account" component={DeleteAccount} />
      <Route path="/notification-settings" component={NotificationSettings} />
      <Route path="/support-help" component={SupportHelp} />
      <Route path="/auth-test" component={AuthTest} />
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
