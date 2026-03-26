export interface PhrasePage {
  title: string;
  content: string[];
}

export interface PhraseEntry {
  id: string;
  title: string;
  publishDate: string;
  category: string;
  pages?: PhrasePage[];
  // Keep these for backward compatibility with existing hardcoded data
  examples: string[];
  notes: string[];
}

export const PHRASES_DATA: PhraseEntry[] = [
  {
    id: "arc",
    title: "Arc",
    publishDate: "2026-03-27 | 03:00",
    category: "Life",
    examples: [
      "When my son came back from a sleep-away camp in upstate New York for a week, he told us the most amazing thing was the sparkling night sky arcing over them when he and his friends looked at with their jaws dropped.",
      "When basketball star Stephen Curry shoots a deep three-pointer, the ball arcs perfectly through the air before dropping into the net."
    ],
    notes: [
      "Background: This word comes from the Latin word arcus, which literally means a bow (like a bow and arrow used for archery). It describes a smooth, continuous, curved shape. In our example sentence, it’s being used as a verb. It paints a breathtaking picture of the sky forming a massive, protective curve stretching entirely over the camp.",
      "When to Use It: You use \"arc\" as a verb when describing something physically curving over a wide space—like a rainbow, a bridge, or a thrown object. You can also use it as a noun to describe the emotional journey of a person over time, known as a \"character arc.\""
    ]
  },
  {
    id: "shake-off",
    title: "Shake off",
    publishDate: "2026-03-27 | 03:00",
    category: "Current Events",
    examples: [
      "When oil prices shot up just a couple of days into the Iran air strikes, the president dismissed it as just a temporary byproduct of his military campaign. Shake it off, he said to the American people.",
      "During the World Cup, Lionel Messi was fouled and fell hard onto the grass, but he just shook it off, stood right back up, and kept playing."
    ],
    notes: [
      "Background: The origin of this idiom is highly physical and visual. Imagine a golden retriever climbing out of a river and vigorously shaking its body to get the water off its fur, or a person brushing dirt off their jacket after a fall. Metaphorically, \"shaking something off\" means to get rid of a minor annoyance, a slight injury, or a bad mood by simply refusing to let it bother you.",
      "When to Use It: You use this phrase when someone successfully ignores unfair criticism, recovers instantly from a minor physical mistake, or gets over a small inconvenience (like a temporary price increase)."
    ]
  },
  {
    id: "fever-pitch",
    title: "Fever pitch",
    publishDate: "2026-03-26 | 03:00",
    category: "Current Events",
    examples: [
      "With recent airport accidents around the country, the need to staff up airports in the U.S. due to a government shutdown is reaching a fever pitch.",
      "The excitement among fans reached a fever pitch the moment Taylor Swift stepped onto the stage for the opening night of her tour."
    ],
    notes: [
      "Background: This phrase has medical origins. In the past, doctors monitored a patient's temperature closely during severe illnesses. The \"fever pitch\" was the absolute highest, most intense, and often most dangerous point of the fever right before it finally broke. Today, we use it metaphorically to describe a situation where emotions, excitement, or panic have reached their absolute maximum level.",
      "When to Use It: Use this phrase for high-tension, highly emotional, or intensely exciting situations that involve large groups of people, the public, or the media. It is perfect for describing elections, sports finals, or public outrage."
    ]
  },
  {
    id: "hole-up",
    title: "Hole up",
    publishDate: "2026-03-26 | 11:00",
    category: "Current Events",
    examples: [
      "Because of the intensifying air strikes, the new leaders of Iran have to hole up in a deep cave under a mountain to stay alive.",
      "Whenever the author George R.R. Martin needs to meet a strict publishing deadline, he completely logs off the internet and holes up in a remote mountain cabin to write."
    ],
    notes: [
      "Background: This is a very visual idiom that comes directly from the animal kingdom. Think of a bear retreating to a cave for the winter, or a fox diving into a burrow to escape a hunting dog. They are literally putting themselves into a hole for protection or isolation. Over time, it was applied to humans seeking shelter, hiding from danger, or isolating themselves from the outside world.",
      "When to Use It: You can use this for serious, life-or-death situations (like the example sentence), but it is also widely used in everyday life to describe voluntary, cozy isolation to avoid bad weather or distractions."
    ]
  },
  {
    id: "hammer-out",
    title: "Hammer out",
    publishDate: "2026-03-27 | 03:00",
    category: "Current Events",
    examples: [
      "Right when the Pentagon kicked out Anthropic as its artificial intelligence vendor, OpenAI hammered out a 100-page deal to replace Anthropic to help the US military with its technology.",
      "After months of strikes and protests, it took several exhausting days of negotiation for the leaders of the Writers Guild of America to finally hammer out a fair contract with the major Hollywood studios."
    ],
    notes: [
      "Background: This idiom comes from the ancient profession of blacksmithing. A blacksmith takes a piece of raw, glowing-hot iron and literally beats it with a heavy hammer over and over again to shape it into a useful tool, like a horseshoe or a sword. It takes massive physical effort, heat, and repetition to finalize the shape.",
      "When to Use It: We use this metaphorically to describe the exhausting mental effort required to finalize a complex agreement, treaty, or plan. It is almost always used alongside words like deal, contract, details, or compromise."
    ]
  }
];
