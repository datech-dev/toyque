"use client";

import { useState } from "react";
import { MapPin, Phone, Mail, Clock, MessageCircle, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    serviceType: "Children's Toys & Games",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) {
      toast.error("Please enter your name and contact phone number.");
      return;
    }

    setSubmitted(true);
    toast.success("Thank you. Our Ruha Aura care team will contact you within 24 hours.");
  };

  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Customer Care & Concierge
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-normal text-[#1F2421] tracking-tight">
            Contact Ruha Aura
          </h1>
          <div className="w-12 h-px bg-[#1F2421] mx-auto mt-4 mb-3" />
          <p className="text-xs sm:text-sm text-[#6B7280] font-light">
            We are here to help with orders, birthday return hampers, gift advice, and retail enquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left Details (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6">
              <h2 className="font-heading text-2xl font-normal text-[#1F2421]">
                Ruha Aura Retail Store
              </h2>

              <div className="space-y-4 text-xs text-[#6B7280]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#9A6B00] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1F2421] block">Address:</strong>
                    <span>Ruha Aura Retail Hub, Chennai, Tamil Nadu — 600018</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#9A6B00] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1F2421] block">Phone & WhatsApp:</strong>
                    <span>+91 98765 43210</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#9A6B00] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1F2421] block">Email:</strong>
                    <span>hello@ruhaaura.com</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#9A6B00] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1F2421] block">Store Hours:</strong>
                    <span>Monday – Saturday: 10:00 AM – 8:30 PM</span>
                    <span className="block text-[11px] text-[#6B7280]">Sunday: 11:00 AM – 7:00 PM</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EAE4DC]">
                <a
                  href="https://wa.me/919876543210?text=Hello%20Ruha%20Aura%2C%20I%20have%20an%20enquiry%20regarding%20products."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#1F2421] text-white py-3.5 px-4 text-xs font-semibold tracking-wider uppercase rounded shadow hover:bg-[#1F2421]/90 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Instant WhatsApp Concierge</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Form (7 cols) */}
          <div className="lg:col-span-7">
            <div className="bg-white p-8 sm:p-10 rounded-xl border border-[#EAE4DC] shadow-sm">
              <h2 className="font-heading text-2xl font-normal text-[#1F2421] mb-2">
                Send an Enquiry
              </h2>
              <p className="text-xs text-[#6B7280] mb-6 font-light">
                Looking for specific toys, bulk event hampers, or accessory sets? Fill out the details below.
              </p>

              {submitted ? (
                <div className="p-8 text-center bg-[#FDFBF7]/50 rounded-lg border border-[#EAE4DC] space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="font-heading text-lg font-semibold text-[#1F2421]">
                    Message Dispatched Successfully
                  </h3>
                  <p className="text-xs text-[#6B7280] max-w-sm mx-auto font-light">
                    Thank you, {formData.name}. Our Ruha Aura care team will contact you via WhatsApp or phone shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[#1F2421] font-medium mb-1">
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Priya Sharma"
                        className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-3 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#1F2421] font-medium mb-1">
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98403 45678"
                        className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-3 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[#1F2421] font-medium mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="priya@example.com"
                        className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-3 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#1F2421] font-medium mb-1">
                        Category of Interest
                      </label>
                      <select
                        value={formData.serviceType}
                        onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                        className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-3 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                      >
                        <option value="Children's Toys & Games">Children&apos;s Toys & Games</option>
                        <option value="Hair Accessories & Clips">Hair Accessories & Clips</option>
                        <option value="Handcrafted Jewellery">Handcrafted Jewellery</option>
                        <option value="Return Gifts & Hampers">Birthday Return Gifts & Hampers</option>
                        <option value="Order Tracking & Support">Order Tracking & Support</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#1F2421] font-medium mb-1">
                      Enquiry & Product Preferences
                    </label>
                    <textarea
                      rows={4}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Tell us about the age group, desired toys, accessories, or hamper requirements..."
                      className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-3 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 bg-[#1F2421] text-white text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#1F2421]/90 transition-colors flex items-center justify-center gap-2 shadow"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Enquiry</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
