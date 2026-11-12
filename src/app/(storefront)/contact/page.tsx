"use client";

import { useState } from "react";
import { MapPin, Phone, Mail, Clock, MessageCircle, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    serviceType: "Bespoke Bridal Blouse",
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
    toast.success("Thank you. Our atelier concierge will contact you within 24 hours.");
  };

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Studio Concierge
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-normal text-[#352A24] tracking-tight">
            Contact AAZHI Atelier
          </h1>
          <div className="w-12 h-px bg-[#713D45] mx-auto mt-4 mb-3" />
          <p className="text-xs sm:text-sm text-[#806C59] font-light">
            We welcome salon appointments, bridal consultation bookings, and custom tailoring enquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left Details (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-8 rounded-xl border border-[#927B6B]/20 shadow-sm space-y-6">
              <h2 className="font-heading text-2xl font-normal text-[#352A24]">
                Chennai Flagship Studio
              </h2>

              <div className="space-y-4 text-xs text-[#806C59]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#713D45] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#352A24] block">Address:</strong>
                    <span>142, TTK Road, Alwarpet, Chennai, Tamil Nadu — 600018</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#713D45] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#352A24] block">Phone & WhatsApp:</strong>
                    <span>+91 98765 43210</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#713D45] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#352A24] block">Email:</strong>
                    <span>chennai@aazhi.studio</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#713D45] flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#352A24] block">Studio Hours:</strong>
                    <span>Monday – Saturday: 10:30 AM – 8:00 PM</span>
                    <span className="block text-[11px] text-[#806C59]">Sunday: By private bridal appointment only</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#927B6B]/20">
                <a
                  href="https://wa.me/919876543210?text=Hello%20AAZHI%20Designer%20Studio%2C%20I%20would%20like%20to%20book%20a%20bridal%20consultation."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#713D45] text-white py-3.5 px-4 text-xs font-semibold tracking-wider uppercase rounded shadow hover:bg-[#713D45]/90 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Instant WhatsApp Concierge</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Form (7 cols) */}
          <div className="lg:col-span-7">
            <div className="bg-white p-8 sm:p-10 rounded-xl border border-[#927B6B]/20 shadow-sm">
              <h2 className="font-heading text-2xl font-normal text-[#352A24] mb-2">
                Send an Atelier Enquiry
              </h2>
              <p className="text-xs text-[#806C59] mb-6 font-light">
                Fill in your details and our senior fashion consultant will get in touch with fabric recommendations.
              </p>

              {submitted ? (
                <div className="p-8 text-center space-y-4 bg-[#E9DFD1]/30 rounded-lg border border-[#927B6B]/20 animate-fade-in-scale">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h3 className="font-heading text-xl font-bold text-[#352A24]">
                    Enquiry Received
                  </h3>
                  <p className="text-xs text-[#806C59] max-w-sm mx-auto font-light">
                    Thank you, {formData.name}. Our master stylist will contact you via WhatsApp or phone shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[#352A24] font-medium mb-1">
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Deepa Ramanathan"
                        className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-3 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#352A24] font-medium mb-1">
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98403 45678"
                        className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-3 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[#352A24] font-medium mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="deepa@example.com"
                        className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-3 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#352A24] font-medium mb-1">
                        Service of Interest
                      </label>
                      <select
                        value={formData.serviceType}
                        onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                        className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-3 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                      >
                        <option value="Bespoke Bridal Blouse">Bespoke Bridal Blouse</option>
                        <option value="Handloom Saree Curation">Handloom Saree Curation</option>
                        <option value="Custom Anarkali / Salwar">Custom Anarkali / Salwar</option>
                        <option value="Trousseau Consultation">Complete Bridal Trousseau</option>
                        <option value="Alteration Service">Garment Alteration / Fitting</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[#352A24] font-medium mb-1">
                      Enquiry & Special Instructions
                    </label>
                    <textarea
                      rows={4}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Share your wedding date, embroidery preferences, color palette, or measurements..."
                      className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-3 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 bg-[#352A24] text-white text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#713D45] transition-colors flex items-center justify-center gap-2 shadow"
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

