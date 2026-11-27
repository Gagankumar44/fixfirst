import { useRef, type KeyboardEvent, type FormEvent } from "react";
import {
  AppWindow,
  ArrowUp,
  Cpu,
  Laptop,
  Smartphone,
  Wifi,
  X,
} from "lucide-react";
import { CATEGORIES } from "../../../shared/constants";
import type { CategoryId } from "../../../shared/types";

interface WelcomeScreenProps {
  selectedCategory: CategoryId;
  inputValue: string;
  aiConfigured: boolean | null;
  onSelectCategory: (category: CategoryId) => void;
  onInputChange: (value: string) => void;
  onSubmitProblem: (text: string, category?: CategoryId) => void;
}

const CATEGORY_ICONS: Record<
  Exclude<CategoryId, "unknown">,
  typeof Laptop
> = {
  computers: Laptop,
  smartphones: Smartphone,
  internet: Wifi,
  software: AppWindow,
  other: Cpu,
};

export function WelcomeScreen({
  selectedCategory,
  inputValue,
  aiConfigured,
  onSelectCategory,
  onInputChange,
  onSubmitProblem,
}: WelcomeScreenProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    onSubmitProblem(trimmed, selectedCategory);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = inputValue.trim();
      if (!trimmed) return;
      onSubmitProblem(trimmed, selectedCategory);
    }
  };

  const handleCategoryClick = (id: Exclude<CategoryId, "unknown">) => {
    const next = selectedCategory === id ? "unknown" : id;
    onSelectCategory(next);
    textareaRef.current?.focus();
  };

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="space-y-8">
        <div className="space-y-3 text-center sm:text-left">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827] sm:text-[32px] sm:leading-[1.2]">
            What&apos;s troubling your device today?
          </h1>
          <p className="max-w-[60ch] text-[15px] leading-relaxed text-[#4B5563] sm:text-base">
            Describe the problem. I&apos;ll investigate it step by step and help
            you find the solution.
          </p>
        </div>

        {aiConfigured === false && (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-900"
          >
            <span className="font-semibold">Backend AI key not configured:</span>{" "}
            Set <code className="rounded bg-amber-100 px-1 py-0.5">GEMINI_API_KEY</code>{" "}
            in your project <code className="rounded bg-amber-100 px-1 py-0.5">.env</code>{" "}
            file and restart the server to enable live AI responses.
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-[0_2px_12px_rgba(17,24,39,0.04)] transition-colors focus-within:border-[#1D4ED8]/60 focus-within:ring-4 focus-within:ring-blue-600/8 sm:p-4"
        >
          <label htmlFor="welcome-problem-input" className="sr-only">
            Describe your technical problem
          </label>
          <textarea
            ref={textareaRef}
            id="welcome-problem-input"
            rows={3}
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your technical problem..."
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F4F6] pt-3">
            <div className="flex items-center gap-2">
              {activeCategoryMeta ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-xs font-medium text-[#1D4ED8]">
                  <span>{activeCategoryMeta.label}</span>
                  <button
                    type="button"
                    onClick={() => onSelectCategory("unknown")}
                    aria-label={`Remove ${activeCategoryMeta.label} category`}
                    className="rounded-full p-0.5 hover:bg-blue-200/60 focus:outline-none"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ) : (
                <span className="text-xs text-[#6B7280]">
                  Optional: select a category below, or just type your issue
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={!inputValue.trim()}
              aria-label="Start troubleshooting"
              className="ff-pressable inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <span>Investigate</span>
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </form>

        <section aria-label="Quick start categories" className="space-y-3">
          <p className="text-xs font-medium text-[#6B7280]">
            Quick start by category
          </p>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.id];
              const isSelected = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleCategoryClick(category.id)}
                  aria-pressed={isSelected}
                  className={`ff-pressable inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[13px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isSelected
                      ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#D1D5DB] hover:bg-[#F9FAFB]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? "text-[#1D4ED8]" : "text-[#6B7280]"
                    }`}
                  />
                  <span>{category.label}</span>
                </button>
              );
            })}
          </div>

          {activeCategoryMeta && (
            <div className="ff-animate-in rounded-xl border border-[#E5E7EB] bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium text-[#4B5563]">
                  Common {activeCategoryMeta.label.toLowerCase()} issues — click
                  one to start, or type your own above:
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeCategoryMeta.starters.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => onSubmitProblem(starter, activeCategoryMeta.id)}
                    className="ff-pressable rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-xs font-medium text-[#111827] hover:border-[#1D4ED8]/40 hover:bg-[#EFF6FF] hover:text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
