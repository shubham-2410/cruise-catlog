import { useState } from "react";
import { X, RefreshCw } from "lucide-react";

interface InquireModalProps {
  onClose: () => void;
}

type Puzzle = { question: string; answer: number; options: number[] };

function rnd(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildOptions(correct: number, min: number, max: number): number[] {
  const wrong = new Set<number>();
  const offsets = [-3, -2, -1, 1, 2, 3];
  // shuffle offsets
  for (let i = offsets.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [offsets[i], offsets[j]] = [offsets[j], offsets[i]];
  }
  for (const off of offsets) {
    const v = correct + off;
    if (v >= min && v <= max && v !== correct) wrong.add(v);
    if (wrong.size === 3) break;
  }
  // fallback: pick random if not enough
  while (wrong.size < 3) {
    const v = rnd(min, max);
    if (v !== correct) wrong.add(v);
  }
  const opts = [correct, ...Array.from(wrong)];
  // shuffle opts
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return opts;
}

function generatePuzzle(): Puzzle {
  const ops = ["+", "-", "×"] as const;
  const op = ops[Math.floor(Math.random() * 3)];

  if (op === "+") {
    const ans = rnd(1, 20);
    const a   = rnd(1, 20);
    return { question: `${a} + [ ] = ${a + ans}`, answer: ans, options: buildOptions(ans, 1, 20) };
  } else if (op === "-") {
    const ans = rnd(1, 20);
    const a   = rnd(1, 20);
    return { question: `${a + ans} − [ ] = ${a}`, answer: ans, options: buildOptions(ans, 1, 20) };
  } else {
    const ans = rnd(2, 10);
    const a   = rnd(2, 10);
    return { question: `${a} × [ ] = ${a * ans}`, answer: ans, options: buildOptions(ans, 2, 10) };
  }
}

export function InquireModal({ onClose }: InquireModalProps) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    dateOfBooking: "",
    time: "",
    numberOfPeople: "",
    budget: "",
    extraNote: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [puzzle, setPuzzle] = useState<Puzzle>(generatePuzzle);
  const [puzzleInput, setPuzzleInput] = useState("");
  const [puzzleError, setPuzzleError] = useState(false);
  const puzzleSolved = puzzleInput !== "" && parseInt(puzzleInput, 10) === puzzle.answer;

  const refreshPuzzle = () => {
    setPuzzle(generatePuzzle());
    setPuzzleInput("");
    setPuzzleError(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone number are required.");
      return;
    }
    if (parseInt(puzzleInput, 10) !== puzzle.answer) {
      setPuzzleError(true);
      return;
    }
    setPuzzleError(false);
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          dateOfBooking: form.dateOfBooking || null,
          time: form.time || null,
          numberOfPeople: form.numberOfPeople ? parseInt(form.numberOfPeople) : null,
          budget: form.budget || null,
          extraNote: form.extraNote || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to submit");
      setSubmitted(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border shadow-2xl p-7 relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-secondary text-muted-foreground transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-bold mb-1">Inquire Now</h2>
        <p className="text-muted-foreground text-sm mb-6">Fill in your details and we'll get back to you.</p>

        {submitted ? (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">🛥️</div>
            <h3 className="text-xl font-bold mb-2">Inquiry Received!</h3>
            <p className="text-muted-foreground mb-6">Our team will reach out to you shortly.</p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your Name *</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Rahul Sharma"
                className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Phone Number *</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>

            {/* Date + Time — same column widths as Name + Phone */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 min-w-0 overflow-hidden">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date of Booking</label>
                <input
                  type="date"
                  name="dateOfBooking"
                  value={form.dateOfBooking}
                  onChange={handleChange}
                  className="w-full min-w-0 px-2 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm appearance-none"
                />
              </div>
              <div className="space-y-1.5 min-w-0 overflow-hidden">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preferred Time</label>
                <select
                  name="time"
                  value={form.time}
                  onChange={handleChange}
                  className="w-full min-w-0 px-2 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                >
                  <option value="">Select time</option>
                  <option value="6:00 AM – 8:00 AM">6:00 AM – 8:00 AM</option>
                  <option value="8:00 AM – 10:00 AM">8:00 AM – 10:00 AM</option>
                  <option value="10:00 AM – 12:00 PM">10:00 AM – 12:00 PM</option>
                  <option value="12:00 PM – 2:00 PM">12:00 PM – 2:00 PM</option>
                  <option value="2:00 PM – 4:00 PM">2:00 PM – 4:00 PM</option>
                  <option value="4:00 PM – 6:00 PM">4:00 PM – 6:00 PM</option>
                  <option value="6:00 PM – 8:00 PM">6:00 PM – 8:00 PM</option>
                  <option value="8:00 PM – 10:00 PM">8:00 PM – 10:00 PM</option>
                  <option value="10:00 PM – 12:00 AM">10:00 PM – 12:00 AM</option>
                </select>
              </div>
            </div>

            {/* People + Budget */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Number of People</label>
                <input
                  type="number"
                  name="numberOfPeople"
                  value={form.numberOfPeople}
                  onChange={handleChange}
                  placeholder="e.g. 10"
                  min={1}
                  className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tentative Budget</label>
                <input
                  name="budget"
                  value={form.budget}
                  onChange={handleChange}
                  placeholder="e.g. ₹20,000"
                  className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Extra Note</label>
              <textarea
                name="extraNote"
                value={form.extraNote}
                onChange={handleChange}
                placeholder="Any special requests or questions..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            {/* Math puzzle — bot prevention */}
            <div className={`rounded-2xl border px-4 py-3 space-y-2 ${puzzleError ? "border-red-400 bg-red-50 dark:bg-red-950/20" : "border-border bg-secondary/40"}`}>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Quick check — solve to continue</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-base font-extrabold text-foreground tracking-wide">{puzzle.question}</span>
                <select
                  value={puzzleInput}
                  onChange={e => { setPuzzleInput(e.target.value); setPuzzleError(false); }}
                  className={`w-20 px-2 py-2 rounded-xl border text-sm text-center font-bold outline-none focus:ring-2 focus:ring-primary bg-background ${puzzleError ? "border-red-400 text-red-600" : "border-border"}`}
                >
                  <option value="">Select</option>
                  {puzzle.options.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={refreshPuzzle}
                  title="Get a new puzzle"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              {puzzleError && <p className="text-xs text-red-500 font-medium">That's not right — please try again.</p>}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl font-semibold text-muted-foreground hover:bg-secondary transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !puzzleSolved}
                className="px-6 py-2.5 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {submitting ? "Submitting..." : "Submit Inquiry"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
