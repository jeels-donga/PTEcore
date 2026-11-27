export type ModuleKey = "Speaking" | "Writing" | "Reading" | "Listening";

export interface ImportantSubmoduleMeta {
  module: ModuleKey;
  slug: string;
  title: string;
  description: string;
  category: string;
  iconName: string;
}

export const IMPORTANT_SUBMODULES: ImportantSubmoduleMeta[] = [
  // SPEAKING
  {
    module: "Speaking",
    slug: "Read Aloud",
    title: "Read Aloud",
    description: "Read the given text aloud as clearly and naturally as possible.",
    category: "Read Aloud",
    iconName: "Activity",
  },
  {
    module: "Speaking",
    slug: "Repeat Sentence",
    title: "Repeat Sentence",
    description: "Listen to the sentence and repeat it exactly as you hear it.",
    category: "Repeat Sentence",
    iconName: "Repeat",
  },
  {
    module: "Speaking",
    slug: "Describe Images",
    title: "Describe Image",
    description: "Look at the image and describe it in detail.",
    category: "Describe Image",
    iconName: "Image",
  },
  {
    module: "Speaking",
    slug: "Responding to situation",
    title: "Responding To Situation",
    description: "Respond appropriately to the given situation.",
    category: "Responding To Situation",
    iconName: "MessageSquare",
  },
  {
    module: "Speaking",
    slug: "Answer Short Question",
    title: "Answer Short Question",
    description: "Answer the questions using one or a few words.",
    category: "Answer Short Question",
    iconName: "HelpCircle",
  },

  // WRITING
  {
    module: "Writing",
    slug: "Summarize Written Text Questions",
    title: "Summarize Written Text",
    description: "Read the passage and write a one-sentence summary.",
    category: "Summarize Written Text",
    iconName: "FileText",
  },
  {
    module: "Writing",
    slug: "Write An Email Questions",
    title: "Write An Email",
    description: "Write an email responding to the given situation.",
    category: "Write An Email",
    iconName: "Mail",
  },

  // READING
  {
    module: "Reading",
    slug: "Reading Writing Fill In The Blanks",
    title: "Reading & Writing: Fill In The Blanks",
    description: "Select the most appropriate words from the drop-down lists to complete the text.",
    category: "Reading & Writing: Fill In The Blanks",
    iconName: "Type",
  },
  {
    module: "Reading",
    slug: "Reading Multiple Choice Multiple Answers",
    title: "Multiple Choice-Choose Multiple Answer",
    description: "Read the text and answer the question by selecting all the correct responses.",
    category: "Multiple Choice-Choose Multiple Answer",
    iconName: "CheckSquare",
  },
  {
    module: "Reading",
    slug: "Reading Reorder Paragraphs",
    title: "Re-order Paragraphs",
    description: "Drag the text boxes to reorder them and form a logical text.",
    category: "Re-order Paragraphs",
    iconName: "ArrowUpDown",
  },
  {
    module: "Reading",
    slug: "Reading Fill In The Blanks",
    title: "Reading: Fill In The Blanks",
    description: "Drag the correct words from the box and drop them into the blanks.",
    category: "Reading: Fill In The Blanks",
    iconName: "SquareMousePointer",
  },
  {
    module: "Reading",
    slug: "Reading Multiple Choice Single Answer",
    title: "Multiple Choice-Choose Single Answer",
    description: "Read the text and answer the question by selecting the correct response.",
    category: "Multiple Choice-Choose Single Answer",
    iconName: "CircleDot",
  },

  // LISTENING
  {
    module: "Listening",
    slug: "Summerize spoken",
    title: "Summarize Spoken Item",
    description: "Listen to the recording and write a short summary.",
    category: "Summarize Spoken Item",
    iconName: "AudioLines",
  },
  {
    module: "Listening",
    slug: "Multiple Choice-Choose Multiple Answer",
    title: "Multiple Choice-Choose Multiple Answer",
    description: "Listen to the recording and select all the correct responses.",
    category: "Multiple Choice-Choose Multiple Answer",
    iconName: "ListChecks",
  },
  {
    module: "Listening",
    slug: "Fill In The Blanks",
    title: "Fill In The Blanks",
    description: "Listen to the recording and type the missing words in the blanks.",
    category: "Fill In The Blanks",
    iconName: "TextCursorInput",
  },
  {
    module: "Listening",
    slug: "Multiple Choice-Choose Single Answer",
    title: "Multiple Choice-Choose Single Answer",
    description: "Listen to the recording and select the correct response.",
    category: "Multiple Choice-Choose Single Answer",
    iconName: "CircleCheck",
  },
  {
    module: "Listening",
    slug: "Select Missing Word Item",
    title: "Select Missing Word Item",
    description: "Listen to the recording and select the missing word that completes it.",
    category: "Select Missing Word Item",
    iconName: "Sparkles",
  },
  {
    module: "Listening",
    slug: "Highlight Incorrect Words",
    title: "Highlight Incorrect Words",
    description: "Listen to the recording and click on the words that differ from what is spoken.",
    category: "Highlight Incorrect Words",
    iconName: "Highlighter",
  },
  {
    module: "Listening",
    slug: "Write From Dictation",
    title: "Write From Dictation",
    description: "Listen to the sentence and type it exactly as you hear it.",
    category: "Write From Dictation",
    iconName: "Keyboard",
  },
];

export const TEST_THEMES = [
  "theme-blue",
  "theme-purple",
  "theme-green",
  "theme-orange",
  "theme-pink",
  "theme-darkblue",
] as const;

export const SECTION_ORDER = ["speaking", "writing", "reading", "listening"] as const;

export function getQuestionInstruction(section: string, category: string): string {
  const c = category.toLowerCase();
  if (section === "SPEAKING") {
    if (c.includes("read aloud")) {
      return "Look at the text below. In 35 seconds, you must read this text aloud as naturally and clearly as possible. You have 40 seconds to read aloud.";
    }
    if (c.includes("repeat sentence")) {
      return "You will hear a sentence. Please repeat the sentence exactly as you hear it. You will hear the sentence only once.";
    }
    if (c.includes("describe image")) {
      return "Look at the visual below. In 25 seconds, please speak into the microphone and describe in detail what the graphic is showing. You will have 40 seconds to give your response.";
    }
    if (c.includes("situation")) {
      return "Listen to and read the situation below. In 20 seconds, respond appropriately as if you were speaking to the person described. You have 40 seconds to speak.";
    }
    return "You will hear a question. Please give a simple and short answer. Often just one or a few words is enough.";
  }

  if (section === "WRITING") {
    if (c.includes("summarize")) {
      return "Read the passage below and summarize it using one sentence. Type your response in the box at the bottom of the screen. You have 10 minutes to finish this task. Your response should be between 25 and 50 words.";
    }
    return "Read the prompt below and write an email in response. Type your response in the box at the bottom of the screen. You have 9 minutes to finish this task. Write between 80 and 120 words covering all three themes.";
  }

  if (section === "READING") {
    if (c.includes("reading & writing")) {
      return "Below is a text with blanks. Click on each blank, a list of choices will appear. Select the appropriate answer choice for each blank.";
    }
    if (c.includes("re-order") || c.includes("reorder")) {
      return "The text boxes in the left panel have been placed in a random order. Restore the original order by dragging or moving the text boxes from the left panel to the right panel.";
    }
    if (c.includes("fill in the blanks")) {
      return "In the text below some words are missing. Drag or click words from the box below to the appropriate place in the text.";
    }
    if (c.includes("multiple answer")) {
      return "Read the text and answer the question by selecting all the correct responses. More than one response is correct.";
    }
    return "Read the text and answer the multiple-choice question by selecting the single correct response.";
  }

  // LISTENING
  if (c.includes("summarize spoken")) {
    return "You will hear a short recording. Write a summary for a fellow student who was not present. Write 20–30 words.";
  }
  if (c.includes("fill in the blanks")) {
    return "You will hear a recording. Type the missing words into each blank exactly as you hear them.";
  }
  if (c.includes("highlight incorrect")) {
    return "You will hear a recording. Below is a transcription of the recording. Click on the words in the transcription that differ from what the speaker says.";
  }
  if (c.includes("write from dictation")) {
    return "You will hear a sentence. Type the sentence in the box below exactly as you hear it. You will hear the sentence only once.";
  }
  if (c.includes("select missing word")) {
    return "You will hear a recording. At the end, the last word or group of words has been replaced by a beep. Select the correct option to complete the recording.";
  }
  if (c.includes("multiple answer")) {
    return "Listen to the recording and answer the question by selecting all the correct responses. You will need to select more than one response.";
  }
  return "Listen to the recording and answer the multiple-choice question by selecting the correct response.";
}
