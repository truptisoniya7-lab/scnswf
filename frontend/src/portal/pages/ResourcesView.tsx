import { FileText, Download, ShieldCheck, HeartPulse, FileSpreadsheet, ExternalLink } from 'lucide-react'

interface ResourcesViewProps {
  onShowToast?: (type: 'success' | 'error', message: string) => void
}

const resources = [
  {
    id: 'res-1',
    filename: 'scnswf-rural-health-camp-sop.txt',
    title: 'Rural Health Check-up Camp SOP & Field Handbook',
    category: 'Operations & Guidelines',
    description: 'Complete operational procedure for setting up camp registration desks, doctor booths, and pharmacy dispensing in rural Odisha.',
    fileType: 'Reference Handbook (.txt)',
    icon: FileText,
    badge: 'Essential',
    checklist: [
      '1. Verify venue setup (registration desk, triage station, physician consultation booth, medicine dispensary).',
      '2. Confirm volunteer shift check-in with the district camp coordinator upon arrival.',
      '3. Issue serial tokens cleanly and prioritize elderly patients, pregnant mothers, and infants.',
      '4. Record attendance and submit closing tally before camp wrap-up.',
    ],
  },
  {
    id: 'res-2',
    filename: 'scnswf-patient-vitals-triage-template.csv',
    title: 'Patient Vitals & Medical Screening Triage Sheet',
    category: 'Templates & Clinical',
    description: 'Standardized intake sheet for documenting Blood Pressure, Blood Sugar, SpO2, BMI, and clinical red-flag referrals.',
    fileType: 'CSV Screening Sheet (.csv)',
    icon: FileSpreadsheet,
    badge: 'Template',
    checklist: [
      'Token No,Patient Name,Age,Gender,Blood Pressure (mmHg),Random Blood Sugar (mg/dL),SpO2 (%),Height (cm),Weight (kg),Referral Required (Yes/No),Notes',
    ],
  },
  {
    id: 'res-3',
    filename: 'scnswf-first-aid-golden-hour-protocol.txt',
    title: 'Emergency Medical First Aid & Golden Hour Protocol',
    category: 'Emergency & Safety',
    description: 'First aid emergency action steps for heat stroke, anaphylaxis, severe hypoglycemia, and emergency 108 ambulance dispatch.',
    fileType: 'Field Safety Guide (.txt)',
    icon: HeartPulse,
    badge: 'Safety',
    checklist: [
      '1. Immediate triage for unconsciousness, chest pain, severe dehydration, or respiratory distress.',
      '2. Call Emergency Medical Response (108 / Odisha Ambulance) and notify the camp Lead Physician.',
      '3. Move heat-exhaustion cases to shade, loosen tight clothing, and hydrate orally only if alert.',
      '4. Never dispense prescription drugs without a registered medical practitioner sign-off.',
    ],
  },
  {
    id: 'res-4',
    filename: 'scnswf-volunteer-code-of-ethics.txt',
    title: 'Volunteer Code of Ethics & Patient Confidentiality',
    category: 'Compliance & Ethics',
    description: 'Mandatory ethical code regarding beneficiary privacy, non-discrimination, photograph consent, and respectful communication.',
    fileType: 'Ethics Policy (.txt)',
    icon: ShieldCheck,
    badge: 'Mandatory',
    checklist: [
      '1. Protect all patient personal health records and phone details strictly inside authorized sheets.',
      '2. Obtain explicit verbal/written consent before taking any field photographs or testimonials.',
      '3. Serve every community member equally with dignity regardless of caste, religion, gender, or income.',
      '4. Report safety or safeguarding concerns immediately to the Bhubaneswar HQ team (+91 7327 094 576).',
    ],
  },
  {
    id: 'res-5',
    filename: 'scnswf-community-health-awareness-guide.txt',
    title: 'Community Health Awareness Guide (Odia & English Topics)',
    category: 'Public Awareness',
    description: 'Talking points on diabetes prevention, maternal nutrition, handwashing hygiene, and seasonal monsoon illness prevention.',
    fileType: 'Outreach Guide (.txt)',
    icon: FileText,
    badge: 'Outreach',
    checklist: [
      '1. Clean water and 20-second soap handwashing before meals and after toilet use.',
      '2. Early anemia and blood pressure screening for expectant mothers and elders.',
      '3. Boiled/filtered drinking water and ORS awareness during monsoon outbreaks.',
      '4. Balanced iron/protein local diets and regular follow-ups at SCNSWF mobile clinics.',
    ],
  },
]

export function ResourcesView({ onShowToast }: ResourcesViewProps) {
  const handleDownload = (item: typeof resources[number]) => {
    const content =
      item.id === 'res-2'
        ? item.checklist.join('\n')
        : [
            'SURESH CHANDRA NAYAK SOCIAL WELFARE FOUNDATION (SCNSWF)',
            item.title,
            `Category: ${item.category}`,
            '',
            item.description,
            '',
            'Key Field Checklist / Protocol:',
            ...item.checklist,
            '',
            'Support Helpline: +91 7327 094 576 | Email: contact@scnswf.org',
          ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = item.filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    onShowToast?.('success', `Downloaded ${item.filename}`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#143d2e]">Volunteer Knowledge &amp; Resources</h2>
        <p className="text-xs text-[#526058] mt-1">
          Official standard operating guidelines, screening templates, and training materials for grassroots field work.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {resources.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-6 border border-[#edf3ee] shadow-xs flex flex-col justify-between hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="px-3 py-1 rounded-full bg-[#edf7f0] text-[#14533d] text-[10px] font-bold uppercase tracking-wider">
                    {item.category}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {item.badge}
                  </span>
                </div>

                <div className="flex items-start gap-4 mb-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#f0f6f2] text-[#14533d] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 font-medium">
                  {item.fileType}
                </span>

                <button
                  type="button"
                  onClick={() => handleDownload(item)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#edf7f0] hover:bg-[#d8eedf] text-[#14533d] text-xs font-bold transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Guide</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Resource Notice */}
      <div className="rounded-2xl bg-white p-5 border border-dashed border-[#ccd9cf] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <ExternalLink className="w-4 h-4 text-[#14533d] shrink-0" />
          <span>Need custom training materials or physical banner kits for your district camp? Contact your SCNSWF coordinator at +91 7327 094 576.</span>
        </div>
      </div>
    </div>
  )
}
