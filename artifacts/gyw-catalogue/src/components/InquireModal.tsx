import { useState } from "react";
import { X } from "lucide-react";

interface InquireModalProps {
  onClose: () => void;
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name and phone number are required.");
      return;
    }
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
                  <optgroup label="Morning">
                    <option value="6:00 AM">6:00 AM</option>
                    <option value="6:30 AM">6:30 AM</option>
                    <option value="7:00 AM">7:00 AM</option>
                    <option value="7:30 AM">7:30 AM</option>
                    <option value="8:00 AM">8:00 AM</option>
                    <option value="8:30 AM">8:30 AM</option>
                    <option value="9:00 AM">9:00 AM</option>
                    <option value="9:30 AM">9:30 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                  </optgroup>
                  <optgroup label="Afternoon">
                    <option value="12:00 PM">12:00 PM (Noon)</option>
                    <option value="12:30 PM">12:30 PM</option>
                    <option value="1:00 PM">1:00 PM</option>
                    <option value="1:30 PM">1:30 PM</option>
                    <option value="2:00 PM">2:00 PM</option>
                    <option value="2:30 PM">2:30 PM</option>
                    <option value="3:00 PM">3:00 PM</option>
                    <option value="3:30 PM">3:30 PM</option>
                  </optgroup>
                  <optgroup label="Evening">
                    <option value="4:00 PM">4:00 PM</option>
                    <option value="4:30 PM">4:30 PM</option>
                    <option value="5:00 PM">5:00 PM</option>
                    <option value="5:30 PM">5:30 PM</option>
                    <option value="6:00 PM">6:00 PM</option>
                    <option value="6:30 PM">6:30 PM</option>
                    <option value="7:00 PM">7:00 PM</option>
                    <option value="7:30 PM">7:30 PM</option>
                  </optgroup>
                  <optgroup label="Night">
                    <option value="8:00 PM">8:00 PM</option>
                    <option value="8:30 PM">8:30 PM</option>
                    <option value="9:00 PM">9:00 PM</option>
                    <option value="9:30 PM">9:30 PM</option>
                    <option value="10:00 PM">10:00 PM</option>
                    <option value="10:30 PM">10:30 PM</option>
                    <option value="11:00 PM">11:00 PM</option>
                  </optgroup>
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
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 text-sm"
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
