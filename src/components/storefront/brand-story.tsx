"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Truck, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export function BrandStory() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      toast.success("Thank you for joining our Toyque club!");
      setEmail("");
    }
  };

  return (
    <section
      className="py-12 md:py-16 px-4 sm:px-6 bg-gradient-to-b from-[#F0F7FF] via-[#FFF5FA] to-[#FFFDF5] border-b border-[#E8E2F7]"
      id="about"
    >
      <div className="max-w-[1240px] mx-auto space-y-10">
        {/* Compact Brand Philosophy + Club Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white rounded-3xl border border-[#ebdcd0] p-6 sm:p-8 lg:p-10 shadow-xs"
        >
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-[#ebdcd0] bg-[#f7f2eb]">
              <img
                src="/assets/gift-story.jpg"
                alt="Toyque curated gift unboxing"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <span className="ref-eyebrow mb-0">OUR PHILOSOPHY</span>
            <h2
              style={{
                fontFamily: "var(--serif)",
                fontSize: "clamp(28px, 3.6vw, 42px)",
                lineHeight: 1.12,
                color: "var(--plum)",
                margin: 0,
              }}
            >
              Joy, in the <em className="italic font-normal text-[#964b63]">smallest things.</em>
            </h2>
            <p className="text-sm text-[#6b635b] leading-relaxed max-w-xl">
              At Toyque, happiness lives in little everyday rituals &mdash; watching curious hands explore natural wooden puzzles, building imaginative worlds, and sharing screen-free playtime together. Every toy is hand-inspected and packed with care.
            </p>

            {/* Newsletter Invite integrated cleanly */}
            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#460329] mb-2">
                Join the club for new drops &amp; restocks
              </p>
              <form
                className="flex flex-col sm:flex-row gap-2.5 max-w-md"
                onSubmit={handleSubscribe}
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Enter your email address..."
                  aria-label="Email address"
                  className="flex-1 px-4 py-2.5 rounded-full border border-[#ebdcd0] bg-[#FAF8F4] text-sm text-[#2c1620] focus:outline-none focus:border-[#460329]"
                />
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#00B4D8] to-[#7C3AED] hover:from-[#0096C7] hover:to-[#6D28D9] text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-md shadow-[#7C3AED]/20"
                >
                  Join the club
                </motion.button>
              </form>
            </div>

            <div className="pt-1">
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#460329] hover:underline underline-offset-4"
              >
                <span>Browse all curated collections</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Concise 3-Column Trust Strip */}
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          aria-label="Customer assurances"
        >
          {[
            {
              icon: Sparkles,
              title: "Hand-finished with care",
              desc: "Every clip, piece of jewellery, and wooden toy is inspected by hand for gentle edges and lasting finish.",
            },
            {
              icon: Truck,
              title: "Pan-India tracked delivery",
              desc: "Free shipping on orders above ₹499 with reliable courier tracking to pincodes nationwide.",
            },
            {
              icon: MessageCircle,
              title: "Friendly WhatsApp care",
              desc: "Need shade advice or a custom gift hamper? Message our team directly from any product page.",
            },
          ].map((pillar, i) => {
            const Icon = pillar.icon;
            return (
              <motion.div
                key={pillar.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                whileHover={{ y: -3 }}
                className="flex items-start gap-3.5 bg-white/90 rounded-2xl border border-[#ebdcd0] p-5 shadow-2xs"
              >
                <div className="w-9 h-9 rounded-full bg-[#F7E8EC] text-[#460329] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-medium text-[#460329]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-[#6b635b] mt-1 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
