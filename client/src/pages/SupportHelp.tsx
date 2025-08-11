import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, MessageCircleIcon, PhoneIcon, MailIcon, HelpCircleIcon, AlertCircleIcon, CreditCardIcon } from "lucide-react";

interface FAQ {
  id: string;
  question: string;
  answer: string;
  expanded: boolean;
}

export const SupportHelp = (): JSX.Element => {
  const [, setLocation] = useLocation();
  const [faqs, setFaqs] = useState<FAQ[]>([
    {
      id: "1",
      question: "How do I track my fuel delivery?",
      answer: "You can track your order in real-time by going to 'My Orders' and selecting your active delivery. You'll see the driver's location and estimated arrival time.",
      expanded: false
    },
    {
      id: "2", 
      question: "What payment methods are accepted?",
      answer: "We accept credit cards, debit cards, and cash on delivery. All payments are secure and encrypted.",
      expanded: false
    },
    {
      id: "3",
      question: "How do I cancel my order?",
      answer: "You can cancel your order within 5 minutes of placing it by going to 'My Orders' and selecting 'Cancel Order'. After this period, please contact support.",
      expanded: false
    },
    {
      id: "4",
      question: "What if my Fuel Friend doesn't arrive?",
      answer: "If your Fuel Friend is delayed or doesn't arrive, please contact our support team immediately. We'll help resolve the issue and ensure you get your fuel.",
      expanded: false
    },
    {
      id: "5",
      question: "How do I change my delivery address?",
      answer: "You can update your delivery address in the checkout process before confirming your order. Once confirmed, contact support to make changes.",
      expanded: false
    }
  ]);

  const handleBack = () => {
    setLocation("/settings");
  };

  const toggleFAQ = (id: string) => {
    setFaqs(prev => prev.map(faq => 
      faq.id === id 
        ? { ...faq, expanded: !faq.expanded }
        : { ...faq, expanded: false }
    ));
  };

  const quickActions = [
    {
      icon: <MessageCircleIcon className="w-6 h-6" />,
      title: "Live Chat Support",
      description: "Chat with our support team",
      action: () => setLocation("/live-chat-support")
    },
    {
      icon: <PhoneIcon className="w-6 h-6" />,
      title: "Call Support",
      description: "Speak directly with our team",
      action: () => setLocation("/call")
    },
    {
      icon: <MailIcon className="w-6 h-6" />,
      title: "Email Support", 
      description: "Send us your questions",
      action: () => window.open("mailto:support@fuelfriend.com")
    }
  ];

  const helpTopics = [
    {
      icon: <CreditCardIcon className="w-5 h-5 text-blue-500" />,
      title: "Payment & Billing",
      description: "Questions about payments and charges"
    },
    {
      icon: <HelpCircleIcon className="w-5 h-5 text-green-500" />,
      title: "Using FuelFriend", 
      description: "How to use the app and place orders"
    },
    {
      icon: <AlertCircleIcon className="w-5 h-5 text-orange-500" />,
      title: "Technical Issues",
      description: "App bugs and technical problems"
    }
  ];

  return (
    <div className="relative w-full min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-4">
        <div className="flex items-center">
          <button 
            onClick={handleBack}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors mr-3"
          >
            <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">Support & Help</h1>
        </div>
      </div>

      <div className="px-4 py-6">
        {/* Quick Actions */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">🚀 Quick Support</h3>
          <div className="space-y-3">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.action}
                className="w-full bg-white rounded-2xl border border-gray-200 p-4 flex items-center space-x-4 hover:bg-gray-50 transition-colors"
              >
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                  {action.icon}
                </div>
                <div className="flex-1 text-left">
                  <h4 className="font-medium text-gray-900">{action.title}</h4>
                  <p className="text-sm text-gray-600">{action.description}</p>
                </div>
                <ArrowLeftIcon className="w-5 h-5 text-gray-400 rotate-180" />
              </button>
            ))}
          </div>
        </div>

        {/* Help Topics */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">📚 Help Topics</h3>
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {helpTopics.map((topic, index) => (
              <div key={index} className={`p-4 flex items-center space-x-3 ${index < helpTopics.length - 1 ? 'border-b border-gray-100' : ''}`}>
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  {topic.icon}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900">{topic.title}</h4>
                  <p className="text-sm text-gray-600">{topic.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Frequently Asked Questions */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">❓ Frequently Asked Questions</h3>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div key={faq.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <button
                  onClick={() => toggleFAQ(faq.id)}
                  className="w-full p-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <h4 className="font-medium text-gray-900 pr-4">{faq.question}</h4>
                  <ArrowLeftIcon className={`w-5 h-5 text-gray-400 transition-transform ${faq.expanded ? 'rotate-270' : 'rotate-180'}`} />
                </button>
                {faq.expanded && (
                  <div className="px-4 pb-4">
                    <p className="text-gray-600 text-sm leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-red-50 rounded-2xl p-4 border border-red-200">
          <h3 className="font-semibold text-red-900 mb-2">🚨 Emergency Contact</h3>
          <p className="text-red-700 text-sm mb-3">
            For urgent delivery issues or safety concerns, contact us immediately.
          </p>
          <Button className="w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-xl">
            📞 Emergency Hotline
          </Button>
        </div>
      </div>
    </div>
  );
};