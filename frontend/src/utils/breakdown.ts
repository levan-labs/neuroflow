import type { Language } from '../types'

export type TaskIntent = 'study' | 'write' | 'clean' | 'code' | 'email' | 'read' | 'general'

const INTENT_PATTERNS: Array<{ intent: Exclude<TaskIntent, 'general'>; regex: RegExp }> = [
  {
    intent: 'code',
    regex: /კოდ|პროგრამ|ბაგ|ფუნქცი|კომპონენტ|დეპლო|დოკერ|სკრიპტ|\b(code|coding|debug|bug|fix|feature|refactor|deploy|docker|react|python|api|script|build|test)\b/i,
  },
  {
    intent: 'email',
    regex: /მეილ|ელფოსტ|წერილ|მიწერ|პასუხ|შეტყობინებ|\b(email|mail|inbox|reply|respond|message|send)\b/i,
  },
  {
    intent: 'read',
    regex: /კითხვ|წაკითხვ|წიგნ|თავი|დოკუმენტაცი|სახელმძღვანელ|\b(read|reading|book|chapter|docs|documentation|paper)\b/i,
  },
  {
    intent: 'write',
    regex: /წერა|დაწერ|სტატი|დოკუმენტ|რეპორტ|ანგარიშ|ესე|პოსტ|ჩანაწერ|\b(write|writing|draft|essay|report|article|blog|post|notes)\b/i,
  },
  {
    intent: 'study',
    regex: /სწავლ|გამოცდ|ლექცი|კურს|მომზადებ|გამეორებ|თეორი|\b(study|learn|learning|exam|course|lecture|tutorial|review|practice)\b/i,
  },
  {
    intent: 'clean',
    regex: /დალაგ|მილაგ|გასუფთავ|ოთახ|მაგიდ|სამზარეულ|სახლ|ნაგავ|\b(clean|cleaning|tidy|organize|declutter|room|desk|dishes|laundry)\b/i,
  },
]

export function detectIntent(rawInput: string): TaskIntent {
  const text = rawInput.trim()
  for (const { intent, regex } of INTENT_PATTERNS) {
    if (regex.test(text)) {
      return intent
    }
  }
  return 'general'
}

export function generateMicroSteps(rawInput: string, intent: TaskIntent, lang: Language): string[] {
  const topic = rawInput.trim()

  if (lang === 'ka') {
    switch (intent) {
      case 'study':
        return [
          `გახსენი სასწავლო მასალა თემაზე: „${topic}“ და მოიმზადე წყალი`,
          'დაათვალიერე მხოლოდ სათაურები და საკვანძო ტერმინები (2 წუთი)',
          'ჩაინიშნე 3 მთავარი იდეა ან კონცეფცია საკუთარი სიტყვებით',
          'გააკეთე 1 მარტივი პრაქტიკული მაგალითი ან ტესტი',
        ]
      case 'write':
        return [
          `გახსენი ცარიელი ფაილი თემისთვის: „${topic}“`,
          'ჩამოწერე 3 მოკლე პუნქტი (bullet point) რედაქტირების გარეშე',
          'გაშალე მხოლოდ პირველი პუნქტი 1 უბრალო აბზაცად (5 წუთი)',
          'გადაიკითხე და შეასწორე მხოლოდ აშკარა ხარვეზები',
        ]
      case 'clean':
        return [
          `ჩართე 5-წუთიანი ტაიმერი ზონისთვის: „${topic}“`,
          'მოაშორე მხოლოდ აშკარა ნარჩენები და ზედმეტი ნივთები',
          'დააჯგუფე დარჩენილი ნივთები 2 კატეგორიად: საჭირო და გადასადები',
          'გადაწმინდე ზედაპირი და ისიამოვნე სუფთა სივრცით',
        ]
      case 'code':
        return [
          `გახსენი მხოლოდ 1 შესაბამისი ფაილი ამოცანისთვის: „${topic}“`,
          'დაწერე მინიმალური მუშა ვერსია (TODO/სტაბი) ოპტიმიზაციის გარეშე',
          'გაუშვი და შეამოწმე შედეგი ტერმინალში ან ბრაუზერში',
          'გაასუფთავე კოდი და შეინახე მცირე ცვლილება',
        ]
      case 'email':
        return [
          `გახსენი წერილი/მიმოწერა: „${topic}“`,
          'დაწერე მთავარი სათქმელი 1-2 პირდაპირ წინადადებაში',
          'დაამატე მოკლე მისალმება და კონკრეტული შემდეგი ნაბიჯი',
          'გადაავლე თვალი და დააჭირე გაგზავნას ზედმეტი ფიქრის გარეშე',
        ]
      case 'read':
        return [
          `გახსენი საკითხავი მასალა („${topic}“) სასურველ გვერდზე`,
          'წაიკითხე მხოლოდ პირველი 2 გვერდი ან 1 მოკლე ქვეთავი',
          'მონიშნე 1 საინტერესო ფრაზა ან მთავარი აზრი',
          'შეაჯამე წაკითხული 1 წინადადებით',
        ]
      case 'general':
      default:
        return [
          `მოამზადე სამუშაო გარემო და გახსენი რაც გჭირდება („${topic}“)`,
          'შეასრულე ყველაზე პატარა 2-წუთიანი საწყისი მოქმედება',
          'იმუშავე ძირითად ნაწილზე 10 წუთის განმავლობაში პერფექციონიზმის გარეშე',
          'შეაფასე პროგრესი და მონიშნე შესრულებული ნაბიჯი',
        ]
    }
  }

  // English templates
  switch (intent) {
    case 'study':
      return [
        `Open your study material for "${topic}" and grab a glass of water`,
        'Skim only the headings and key terms for 2 minutes',
        'Write down 3 core takeaways in your own words',
        'Test yourself with 1 quick example or recall question',
      ]
    case 'write':
      return [
        `Open a blank document for "${topic}"`,
        'Brain-dump 3 rough bullet points without editing',
        'Expand just the first bullet point into a messy paragraph (5 mins)',
        'Do a quick 2-minute polish pass',
      ]
    case 'clean':
      return [
        `Set a 5-minute timer for "${topic}"`,
        'Clear out only obvious trash and cups first',
        'Group remaining items into two piles: keep here vs. relocate',
        'Wipe down the main surface and enjoy the visual reset',
      ]
    case 'code':
      return [
        `Open only the primary file needed for "${topic}"`,
        'Write the smallest ugly working draft or stub first',
        'Run and verify the behavior in terminal or browser',
        'Clean up and commit the small win',
      ]
    case 'email':
      return [
        `Open the thread or compose window for "${topic}"`,
        'Draft the core answer in 1-2 direct sentences',
        'Add a brief greeting and clear next step',
        'Read once and hit Send without overthinking',
      ]
    case 'read':
      return [
        `Open "${topic}" to the exact starting page or section`,
        'Read just the first 2 pages or 1 short sub-section',
        'Highlight 1 key sentence that stands out',
        'Summarize what you read in 1 quick line',
      ]
    case 'general':
    default:
      return [
        `Set up your workspace with only what you need for "${topic}"`,
        'Do the tiniest 2-minute starter action to break inertia',
        'Focus on the core action for 10 minutes—done beats perfect',
        'Pause, review progress, and check off your win',
      ]
  }
}

export interface BreakdownResult {
  steps: string[]
  intent: TaskIntent
}

const MAX_TASK_LENGTH = 500

// Uses the AI backend when available and falls back to local templates otherwise.
export async function breakdownTask(rawTask: string, lang: Language): Promise<BreakdownResult> {
  const task = rawTask.trim().slice(0, MAX_TASK_LENGTH)

  try {
    const res = await fetch('/api/breakdown', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, language: lang }),
    })
    if (!res.ok) throw new Error('Backend error')

    const data = await res.json()
    const steps = (data.steps ?? []).map((s: { text: string }) => s.text).filter(Boolean)
    if (steps.length === 0) throw new Error('Empty AI response')
    return { steps, intent: 'general' }
  } catch {
    const intent = detectIntent(task)
    return { steps: generateMicroSteps(task, intent, lang), intent }
  }
}
