import React, { useState, useEffect } from 'react';
import { Bell, BellOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';

export const NotificationSettings: React.FC = () => {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('notifications_enabled');
    if (saved === 'true' && permission === 'granted') {
      setIsSubscribed(true);
    }
  }, [permission]);

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') return;
    
    const result = await Notification.requestPermission();
    setPermission(result);
    
    if (result === 'granted') {
      setIsSubscribed(true);
      localStorage.setItem('notifications_enabled', 'true');
      
      // Send a welcome notification
      new Notification("Chattable Daily", {
        body: "You're all set! We'll notify you when new phrases are ready.",
        icon: "/logo.png" // Placeholder
      });
    }
  };

  const toggleSubscription = () => {
    if (isSubscribed) {
      setIsSubscribed(false);
      localStorage.setItem('notifications_enabled', 'false');
    } else {
      requestPermission();
    }
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-brand-ink/5 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-300",
            isSubscribed ? "bg-green-100 text-green-600" : "bg-brand-orange/10 text-brand-orange"
          )}>
            {isSubscribed ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="font-bold text-brand-ink">Daily Notifications</h4>
            <p className="text-xs text-brand-ink/40 font-medium uppercase tracking-widest">Twice a day max</p>
          </div>
        </div>
        <button
          onClick={toggleSubscription}
          className={cn(
            "px-6 py-2 rounded-full text-sm font-bold transition-all duration-300",
            isSubscribed 
              ? "bg-brand-ink text-white hover:bg-brand-ink/90" 
              : "bg-brand-orange text-white hover:shadow-lg hover:shadow-brand-orange/20"
          )}
        >
          {isSubscribed ? "Disable" : "Enable"}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {permission === 'denied' ? (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-3 p-4 rounded-2xl bg-red-50 text-red-600 text-sm"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <p>Notifications are blocked in your browser settings. Please enable them to receive daily phrases.</p>
          </motion.div>
        ) : isSubscribed ? (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-3 p-4 rounded-2xl bg-green-50 text-green-600 text-sm"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <p>You'll receive a notification at 9:00 AM and 6:00 PM with your daily phrases.</p>
          </motion.div>
        ) : (
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-brand-ink/60 leading-relaxed"
          >
            Stay consistent! Get a quick nudge when your daily phrases are ready for you.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};
