import { Link } from "react-router-dom"
import { ArrowRight, Quote } from "lucide-react"
import { Container, SectionHeading } from "./index"

const BENEFICIARY_STORIES = [
  {
    quote:
      "The mobile medical team reached our cut-off village during monsoon and saved my child.",
    author: "Mamata Nayak",
    role: "Mother & Beneficiary",
    location: "Nayagarh District",
    tag: "Mobile Health Unit",
  },
  {
    quote:
      "SCNSWF’s monthly village camp checks my blood pressure for free right near home.",
    author: "Ramesh Majhi",
    role: "Senior Resident",
    location: "Koraput Block",
    tag: "Geriatric Care",
  },
  {
    quote:
      "Their campus hygiene sessions helped young women talk openly about menstrual health.",
    author: "Sunita Sahoo",
    role: "Student & Volunteer",
    location: "Bhubaneswar",
    tag: "Hygiene Outreach",
  },
  {
    quote:
      "Before SCNSWF's health camp, I never had a proper check-up. They diagnosed my blood pressure early and provided medicines. Now I feel hopeful.",
    author: "Lakshmi Devi",
    role: "Rural Beneficiary",
    location: "Puri",
    tag: "Health Camp",
  },
  {
    quote:
      "The menstrual hygiene session at my college was eye-opening. I learned sustainable practices and now I'm more confident about my health.",
    author: "Rohan S.",
    role: "Student",
    location: "Bhubaneswar",
    tag: "Menstrual Hygiene",
  },
]

export default function BeneficiaryStories({ showArchiveLink = false }: { showArchiveLink?: boolean }) {
  return (
      <section aria-label="Real Stories of Impact" className="py-16 md:py-24 bg-white border-t border-slate-200">
        <Container size="xl">
          <SectionHeading
            align="center"
            badge="Voices from the Ground"
            badgeVariant="medical"
            title="Real Stories of Impact"
            description="Voices from rural mothers, elders, and youth we serve."
          />

          <div className="flex flex-wrap justify-center gap-6">
            {BENEFICIARY_STORIES.map((story) => (
              <div
                key={story.author}
                className="w-full md:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] p-6 sm:p-7 rounded-2xl border border-slate-200 bg-[#fcfefd] flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {story.tag}
                    </span>
                    <Quote className="w-5 h-5 text-emerald-300" />
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed font-sans italic mb-6">
                    "{story.quote}"
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-heading font-bold text-sm text-slate-900">{story.author}</h4>
                    <p className="text-xs text-slate-500">{story.role}</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">{story.location}</span>
                </div>
              </div>
            ))}
          </div>

          {showArchiveLink && <div className="text-center mt-8">
            <Link
              to="/stories"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#105e49] hover:underline"
            >
              <span>Browse all stories & health insights</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>}
        </Container>
      </section>
  )
}
