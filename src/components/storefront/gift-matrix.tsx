import Link from "next/link";
import { Gift, Sparkles, ArrowRight, MessageCircle } from "lucide-react";

export function GiftMatrix() {
  const budgetFilters = [
    {
      title: "Under ₹499",
      desc: "Delicate hair bows, claw clips & pocket wooden toys",
      badge: "Budget Friendly",
      href: "/shop?maxPrice=499",
    },
    {
      title: "Under ₹999",
      desc: "Anti-tarnish floral studs, sensory learning toys & sets",
      badge: "Most Popular",
      href: "/shop?maxPrice=999",
    },
    {
      title: "Luxury Sets (₹1,000+)",
      desc: "Heirloom beechwood sets & statement jewellery gift suites",
      badge: "Premium Gifting",
      href: "/shop?minPrice=1000",
    },
  ];

  const recipientFilters = [
    {
      age: "Ages 1–3",
      title: "Toddlers & Little Explorers",
      desc: "Beechwood grasp toys, xylophones & sensory puzzles",
      href: "/shop?category=kids-toys&targetAgeGroup=1-3",
    },
    {
      age: "Ages 4–7",
      title: "Curious Little Learners",
      desc: "Cognitive wooden puzzles, tic-tac-toe & weather boards",
      href: "/shop?category=kids-toys&targetAgeGroup=4-7",
    },
    {
      age: "Ages 8+",
      title: "Girls & Young Stylists",
      desc: "Snag-free satin scrunchies, claw clips & floral sets",
      href: "/shop?category=hair-clips",
    },
    {
      age: "Everyday",
      title: "For Her — Everyday Luxury",
      desc: "18K anti-tarnish waterproof earrings & delicate necklaces",
      href: "/shop?category=earrings",
    },
  ];

  return (
    <section className="py-16 sm:py-20 bg-[#FAF8F4] border-b border-[#EAE4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#EAE4DC] shadow-2xs mb-3">
            <Gift className="w-3.5 h-3.5 text-[#B38B45]" />
            <span className="text-[11px] font-bold tracking-widest uppercase text-[#202321]">
              Gift Studio
            </span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-[#202321]">
            Find the <span className="italic font-serif text-[#B38B45]">Perfect Gift</span>
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-600 font-normal">
            Whether for a birthday milestone, festive celebration, or a gentle everyday surprise.
          </p>
        </div>

        {/* Section A: Shop By Budget */}
        <div className="mb-12">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="w-4 h-4 text-[#B38B45]" />
            <h3 className="font-heading text-lg font-bold text-[#202321]">
              Shop by Budget
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {budgetFilters.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group bg-white rounded-2xl border border-[#EAE4DC] p-6 hover:border-[#C6A66B] hover:shadow-md transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FAF8F4] text-[#B38B45] border border-[#EAE4DC] mb-3">
                    {item.badge}
                  </span>
                  <h4 className="font-heading text-xl font-bold text-[#202321] group-hover:text-[#B38B45] transition-colors">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600 font-normal leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#F5EFE6] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#202321] group-hover:text-[#B38B45] transition-colors">
                  <span>Browse Gifts</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Section B: Shop By Recipient & Age */}
        <div>
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="w-4 h-4 text-[#B38B45]" />
            <h3 className="font-heading text-lg font-bold text-[#202321]">
              Shop by Age &amp; Recipient
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {recipientFilters.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group bg-white rounded-2xl border border-[#EAE4DC] p-5 hover:border-[#C6A66B] hover:shadow-md transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B38B45] block mb-1">
                    {item.age}
                  </span>
                  <h4 className="font-heading text-base font-bold text-[#202321] group-hover:text-[#B38B45] transition-colors">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-600 font-normal line-clamp-2">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#F5EFE6] flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#202321] group-hover:text-[#B38B45] transition-colors">
                  <span>Explore</span>
                  <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Concierge Callout Banner */}
        <div className="mt-12 bg-white rounded-3xl border border-[#EAE4DC] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-heading text-lg sm:text-xl font-bold text-[#202321]">
              Curating Birthday Favors or a Custom Hamper?
            </h4>
            <p className="text-xs sm:text-sm text-slate-600">
              Our styling team assists with custom gift wrapping, handwritten greeting notes, and bulk party favors.
            </p>
          </div>

          <a
            href="https://wa.me/919777052445?text=Hello%20Ruha%20Aura,%20I%20would%20like%20assistance%20with%20gift%20curation"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 px-6 py-3 rounded-xl bg-[#202321] text-white text-xs font-bold tracking-wider uppercase hover:bg-black transition-all flex items-center gap-2 shadow-sm"
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp Concierge</span>
          </a>
        </div>

      </div>
    </section>
  );
}

