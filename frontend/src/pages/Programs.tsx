import { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Link } from "react-router-dom"
import {
  Heart, MapPin, ArrowRight, Activity,
  Baby, GraduationCap, Megaphone, Droplets, HandHeart,
  Stethoscope, CheckCircle2, RefreshCw, AlertCircle, Wifi,
  TestTube, Pill, TrendingUp
} from "lucide-react"
import { ImagePlaceholder } from "../components/ui/ImagePlaceholder"
import { usePrograms } from "../hooks/usePrograms"
import type { Program } from "../types"

const SERVICE_OVERVIEW = [
  { icon: Stethoscope, title: "Medical Consultations", description: "Free consultations by qualified doctors", iconStyle: "bg-blue-100 text-blue-600" },
  { icon: TestTube, title: "Diagnostic Tests", description: "Basic blood pressure, sugar, fever detection", iconStyle: "bg-emerald-100 text-emerald-600" },
  { icon: Pill, title: "Medicine Distribution", description: "Free medicines for common ailments", iconStyle: "bg-purple-100 text-purple-600" },
  { icon: GraduationCap, title: "Health Education", description: "Awareness sessions on hygiene & prevention", iconStyle: "bg-orange-100 text-orange-600" },
]

const AREAS_COVERED = [
  "Rural blocks across Odisha",
  "Urban slum clusters in Bhubaneswar",
  "Remote tribal hamlets",
  "Coastal fishing communities",
]

const IMPACT_ACHIEVED = [
  "Thousands of beneficiaries reached annually",
  "Significant reduction in preventable illnesses",
  "Increased health awareness in communities",
  "Strengthened referral linkages with hospitals",
]

/* ── Fallback Program Data ── */
interface ProgramDisplayItem {
  id?: string
  slug: string
  icon: typeof Activity
  tag: string
  title: string
  summary: string
  description: string
  coverage: string
  focus: string
  services: string[]
  color: string
  bg: string
  image?: string
  placeholderLabel?: string
}

const DEFAULT_PROGRAMS: ProgramDisplayItem[] = [
  {
    slug: "healthcare-medical-relief",
    icon: Activity,
    tag: "Primary Healthcare",
    title: "Healthcare & Medical Relief",
    summary: "Mobile clinics, doctor checkups, diagnostics, and free medicines for rural villages.",
    description: "",
    coverage: "Khurda, Nayagarh & rural Odisha",
    focus: "Doorstep Clinics & Diagnostics",
    services: [
      "Doctor Consultations",
      "BP & Blood Sugar Screenings",
      "Free Essential Medicines",
      "Hospital Referral Linkage",
    ],
    color: "#1b6b68",
    bg: "#edfafa",
    image: "/images/events/free-skin-health-camp-balashram.jpg",
    placeholderLabel: "Free Medical Camp & Check-up",
  },
  {
    slug: "maternal-child-health",
    icon: Baby,
    tag: "Maternal Wellness",
    title: "Maternal & Child Health",
    summary: "Prenatal checkups, safe delivery guidance, and newborn nutrition support.",
    description: "",
    coverage: "Tribal & rural areas of Odisha",
    focus: "Prenatal Care & Maternal Nutrition",
    services: [
      "Antenatal Checkups",
      "Nutrition & Anemia Support",
      "Safe Delivery Counseling",
      "Infant Immunization Tracking",
    ],
    color: "#c94a2e",
    bg: "#fde8e0",
    image: "/images/healthcare/womens-health-hygiene-centurion-auditorium.jpg",
    placeholderLabel: "Women's Health & Hygiene Education",
  },
  {
    slug: "education-skill-development",
    icon: GraduationCap,
    tag: "Livelihood & Skills",
    title: "Education & Skill Development",
    summary: "Vocational training, tailoring, and digital skills for rural youth and women.",
    description: "",
    coverage: "Rural & peri-urban Odisha",
    focus: "Vocational & Digital Skills",
    services: [
      "Tailoring & Garment Training",
      "Basic Computer Literacy",
      "Women SHG Support",
      "Market Linkage Assistance",
    ],
    color: "#d97706",
    bg: "#fffbeb",
    image: "/images/healthcare/saukhyam-pads-campus-outreach.jpg",
    placeholderLabel: "Sustainable Hygiene & Skill Enterprise",
  },
  {
    slug: "health-awareness",
    icon: Megaphone,
    tag: "Preventive Awareness",
    title: "Health & Hygiene Awareness Campaigns",
    summary: "Community drives on sanitation, menstrual hygiene, and disease prevention.",
    description: "",
    coverage: "Rural communities & local schools",
    focus: "Sanitation & Preventive Health",
    services: [
      "Menstrual Hygiene Sessions",
      "Handwashing Demonstrations",
      "Dengue & Malaria Prevention",
      "School Health Camps",
    ],
    color: "#1b6b68",
    bg: "#edfafa",
    image: "/images/education/child-health-handwashing.jpg",
    placeholderLabel: "Community Health & Hygiene Awareness Camp",
  },
  {
    slug: "clean-water-sanitation",
    icon: Droplets,
    tag: "WASH Initiatives",
    title: "Clean Water & Sanitation",
    summary: "Safe drinking water access, filtration demos, and school sanitation support.",
    description: "",
    coverage: "Rural & flood-prone blocks",
    focus: "Safe Drinking Water & WASH",
    services: [
      "Water Quality Testing",
      "Household Filtration Demos",
      "School Sanitation Support",
      "Flood Hygiene Education",
    ],
    color: "#279490",
    bg: "#edfafa",
    image: "/images/education/global-handwashing-day.jpg",
    placeholderLabel: "WASH & Hygiene Education Campaign",
  },
  {
    slug: "disaster-relief-community-welfare",
    icon: HandHeart,
    tag: "Community Inclusion",
    title: "Disaster Relief & Community Welfare",
    summary: "Emergency rations during cyclones/floods and assistive aid for seniors and PwDs.",
    description: "",
    coverage: "Coastal & riverine Odisha",
    focus: "Emergency Relief & Mobility Aid",
    services: [
      "Emergency Food & Water Relief",
      "Wheelchair & Crutch Support",
      "Disability Certificate Help",
      "Welfare Pension Linkage",
    ],
    color: "#134a48",
    bg: "#edfafa",
    image: "/images/healthcare/body-pain-causes-cures.jpg",
    placeholderLabel: "Disaster Relief & Community Care",
  },
]

export default function Programs() {
  const [selectedTag, setSelectedTag] = useState("all")

  // React Query call to backend REST API
  const { data: apiResponse, isLoading, isError, refetch, isFetching } = usePrograms()

  // Normalize and merge live API data with icon/styling metadata
  const programsList: ProgramDisplayItem[] = useMemo(() => {
    if (apiResponse && apiResponse.data) {
      return apiResponse.data.map((p: Program) => {
        // Match only styling for the exact program slug.
        const matched = DEFAULT_PROGRAMS.find(
          (d) => d.slug === p.slug
        )
        return {
          id: p.id,
          slug: p.slug,
          icon: matched?.icon || Activity,
          tag: matched?.tag || "Program",
          title: p.title,
          summary: p.summary,
          description: p.description,
          coverage: p.geographical_coverage || "Not specified",
          focus: p.problem_addressed || "Not specified",
          services: p.key_services ?? [],
          color: matched?.color || "#1b6b68",
          bg: matched?.bg || "#edfafa",
          image: p.cover_image_url || matched?.image,
          placeholderLabel: p.title,
        }
      })
    }
    // Fallback only if backend data is unavailable
    return DEFAULT_PROGRAMS
  }, [apiResponse])

  // Client filtering by category tag
  const filteredPrograms = useMemo(() => {
    return programsList.filter((item) => {
      return selectedTag === "all" || item.tag === selectedTag
    })
  }, [programsList, selectedTag])

  const availableTags = useMemo(() => {
    const tags = Array.from(new Set(programsList.map((p) => p.tag)))
    return ["all", ...tags]
  }, [programsList])

  return (
    <>
      {/* ── Hero ── */}
      <section
        className="relative pt-16 pb-12 sm:pt-24 sm:pb-14 md:pt-28 md:pb-18 overflow-hidden"
        style={{
          background: "linear-gradient(155deg, #0a1f1e 0%, #134a48 50%, #1b6b68 90%)",
        }}
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            style={{
              position: "absolute",
              top: "-10%",
              right: "-5%",
              width: 500,
              height: 500,
              borderRadius: "50%",
              background: "rgba(39,148,144,0.14)",
              filter: "blur(75px)",
            }}
          />
        </div>

        <div className="container-custom relative z-10">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span
                className="inline-flex items-center gap-2 text-xs md:text-sm font-semibold px-3.5 py-1.5 rounded-full border"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderColor: "rgba(255,255,255,0.18)",
                  color: "#9de4e3",
                  backdropFilter: "blur(8px)",
                }}
              >
                <Heart size={14} className="text-amber-300" fill="currentColor" />
                <span>Ground-Level Health & Social Interventions · Odisha</span>
              </span>

              {/* API Connection Indicator (hidden once connected) */}
              {(isLoading || isError) && (
                <span
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-mono"
                  style={{
                    background: isError ? "rgba(239, 68, 68, 0.2)" : "rgba(34, 197, 94, 0.2)",
                    borderColor: isError ? "rgba(239, 68, 68, 0.4)" : "rgba(34, 197, 94, 0.4)",
                    color: isError ? "#fca5a5" : "#86efac",
                  }}
                >
                  <Wifi size={12} className={isFetching ? "animate-pulse" : ""} />
                  {isLoading ? "Connecting to API…" : "Using Local Cache"}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white leading-tight mb-4">
              Our <span className="text-gradient">Programs</span>
            </h1>
            <p className="text-base sm:text-lg leading-relaxed max-w-2xl mb-6 font-normal" style={{ color: "rgba(255,255,255,0.85)" }}>
              Targeted programs for primary healthcare, maternal wellness, and rural livelihoods.
            </p>

            {/* Quick anchors */}
            <div className="flex flex-wrap gap-2 pt-2">
              {programsList.map(p => (
                <a
                  key={p.slug}
                  href={`#${p.slug}`}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all hover:bg-white/20"
                  style={{
                    background: "rgba(255,255,255,0.12)",
                    color: "rgba(255,255,255,0.9)",
                    border: "1px solid rgba(255,255,255,0.15)",
                  }}
                >
                  {p.title}
                </a>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 leading-none">
          <svg viewBox="0 0 1440 36" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" className="w-full h-8">
            <path d="M0 36L1440 36L1440 8C1200 32 800 0 480 18C240 32 0 8 0 8L0 36Z" fill="#ffffff" />
          </svg>
        </div>
      </section>

      {/* ── Category Filter Bar ── */}
      <section className="bg-slate-50 border-b border-slate-200 py-3 sm:py-4 sticky top-16 sm:top-[72px] lg:top-20 z-20 backdrop-blur-md bg-slate-50/90 shadow-xs">
        <div className="container-custom">
          <div className="flex items-center justify-between lg:justify-center gap-2 min-w-0">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 min-w-0">
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedTag === tag
                      ? "bg-teal-700 text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tag === "all" ? "All Programs" : tag}
                </button>
              ))}
            </div>

            <button
              onClick={() => refetch()}
              disabled={isFetching}
              title="Sync from server"
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-teal-700 transition-colors shrink-0 ml-2 cursor-pointer"
            >
              <RefreshCw size={14} className={isFetching ? "animate-spin text-teal-600" : ""} />
            </button>
          </div>
        </div>
      </section>

      {/* ── Programs List ── */}
      <section className="py-14 md:py-20 bg-white">
        <div className="container-custom space-y-16">
          {isLoading && (
            <div className="space-y-8 animate-pulse">
              {[1, 2].map((n) => (
                <div key={n} className="p-8 rounded-3xl border border-slate-200 bg-slate-50">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-7 space-y-4">
                      <div className="h-6 w-32 bg-slate-200 rounded-full" />
                      <div className="h-8 w-3/4 bg-slate-200 rounded-lg" />
                      <div className="h-4 w-full bg-slate-200 rounded" />
                      <div className="h-4 w-5/6 bg-slate-200 rounded" />
                      <div className="h-16 bg-slate-200 rounded-xl" />
                    </div>
                    <div className="lg:col-span-5 h-64 bg-slate-200 rounded-2xl" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && filteredPrograms.length === 0 && (
            <div className="text-center py-16 p-8 rounded-3xl border border-dashed border-slate-300">
              <AlertCircle size={36} className="mx-auto text-slate-400 mb-3" />
              <h3 className="font-display text-lg font-bold text-slate-800">No programs found</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-4">
                No active program found in this category. Try selecting another filter.
              </p>
              <button
                onClick={() => setSelectedTag("all")}
                className="btn btn-secondary text-xs cursor-pointer"
              >
                View All Programs
              </button>
            </div>
          )}

          <AnimatePresence>
            {!isLoading && filteredPrograms.map(({ slug, icon: Icon, tag, title, summary, coverage, focus, services, color, bg, image, placeholderLabel }) => (
              <motion.div
                key={slug}
                id={slug}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5 }}
                className="scroll-mt-32 p-4 min-[360px]:p-6 sm:p-8 rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
                  {/* Left: Text & Services */}
                  <div className="lg:col-span-7">
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: bg }}>
                        <Icon size={20} style={{ color }} />
                      </div>
                      <span
                        className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                        style={{ background: bg, color }}
                      >
                        {tag}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl sm:text-3xl font-bold mb-2.5 text-slate-900">
                      {title}
                    </h2>
                    <p className="text-sm sm:text-base leading-relaxed mb-5 text-slate-600 line-clamp-2">
                      {summary}
                    </p>

                    {/* Coverage & Focus info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                      <div className="flex items-start gap-2">
                        <MapPin size={16} className="text-teal-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-800">Coverage:</span>
                          <div className="text-slate-600 line-clamp-1">{coverage}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Stethoscope size={16} className="text-teal-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-800">Focus:</span>
                          <div className="text-slate-600 line-clamp-1">{focus}</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col min-[420px]:flex-row flex-wrap items-stretch min-[420px]:items-center gap-3 sm:gap-4">
                      <Link to={`/programs/${slug}`} className="btn btn-secondary text-xs sm:text-sm">
                        View Details <ArrowRight size={16} />
                      </Link>
                      <Link to="/donate" className="btn btn-accent text-xs sm:text-sm">
                        <Heart size={14} fill="currentColor" /> Support Program
                      </Link>
                    </div>
                  </div>

                  {/* Right: Visual Area with Image & Key Services */}
                  <div className="lg:col-span-5 flex flex-col gap-4">
                    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
                      <ImagePlaceholder
                        src={image}
                        label={placeholderLabel || title}
                        aspect="16/10"
                        className="w-full"
                        objectFit="cover"
                      />
                    </div>

                    {services.length > 0 && <div className="p-4 rounded-2xl border" style={{ background: bg, borderColor: `${color}25` }}>
                      <h3 className="font-display font-bold text-xs uppercase tracking-wider mb-2.5 text-slate-900">
                        Key Services
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {services.map(s => (
                          <li key={s} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                            <CheckCircle2 size={14} style={{ color }} className="shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </section>

      {/* ── Organization-wide services and reach ── */}
      <section aria-labelledby="our-services-heading" className="py-14 md:py-20 bg-white border-t border-slate-200">
        <div className="container-custom">
          <h2 id="our-services-heading" className="font-display text-2xl sm:text-3xl font-bold text-center text-slate-900 mb-8 sm:mb-10">
            Our Services
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {SERVICE_OVERVIEW.map(({ icon: Icon, title, description, iconStyle }) => (
              <article key={title} className="flex flex-col items-center rounded-2xl bg-slate-50 border border-slate-100 p-6 sm:p-7 text-center">
                <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-4 ${iconStyle}`}>
                  <Icon size={28} aria-hidden="true" />
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 mb-2">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{description}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 sm:mt-12 grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8">
            <article className="rounded-2xl bg-[#f0f7f4] p-6 sm:p-8">
              <h3 className="font-display text-xl font-bold text-slate-900 mb-5">Areas Covered</h3>
              <ul className="space-y-3.5">
                {AREAS_COVERED.map(area => (
                  <li key={area} className="flex items-start gap-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <CheckCircle2 size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="rounded-2xl bg-[#fdf5ef] p-6 sm:p-8">
              <h3 className="font-display text-xl font-bold text-slate-900 mb-5">Impact Achieved</h3>
              <ul className="space-y-3.5">
                {IMPACT_ACHIEVED.map(impact => (
                  <li key={impact} className="flex items-start gap-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <TrendingUp size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-orange-600" />
                    <span>{impact}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* ── Bottom CTA ── */}
      <section className="py-14 bg-slate-50 border-t border-slate-200">
        <div className="container-custom text-center max-w-2xl mx-auto">
          <h2 className="font-display text-3xl font-bold text-slate-900 mb-3">
            Collaborate on a Program
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Partner with us to expand rural healthcare and community outreach.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/get-involved/partner" className="btn btn-primary">
              Partner with Us <ArrowRight size={16} />
            </Link>
            <Link to="/contact" className="btn btn-secondary">
              Contact Program Team
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
