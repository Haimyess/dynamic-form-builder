<script setup lang="ts">
import { ref, computed } from "vue";

// ── Config — replace with your deployed Apps Script URL ──────
const APPS_SCRIPT_URL = import.meta.env.VITE_FEEDBACK_SCRIPT_URL ?? "";

// ── State ────────────────────────────────────────────────────
const isOpen = ref(false);
const submitted = ref(false);
const loading = ref(false);
const error = ref("");

const name = ref("");
const feedback = ref("");

const nameError = ref(false);
const feedbackError = ref(false);

// ── Toggle ───────────────────────────────────────────────────
function toggle() {
  isOpen.value = !isOpen.value;
  if (!isOpen.value) resetForm();
}

function resetForm() {
  setTimeout(() => {
    submitted.value = false;
    name.value = "";
    feedback.value = "";
    nameError.value = false;
    feedbackError.value = false;
    error.value = "";
    loading.value = false;
  }, 300); // wait for close animation
}

// ── Submit ───────────────────────────────────────────────────
async function submit() {
  nameError.value = !name.value.trim();
  feedbackError.value = !feedback.value.trim();
  if (nameError.value || feedbackError.value) return;

  loading.value = true;
  error.value = "";

  try {
    if (!APPS_SCRIPT_URL) {
      // Dev mode — simulate success after 800ms
      await new Promise((r) => setTimeout(r, 800));
    } else {
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        // Apps Script requires no-cors when called from browser
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.value.trim(),
          feedback: feedback.value.trim(),
          timestamp: new Date().toISOString(),
          page: window.location.href,
        }),
      });
    }
    submitted.value = true;
  } catch (e: any) {
    error.value = "Could not send feedback. Please try again.";
  } finally {
    loading.value = false;
  }
}

const charCount = computed(() => feedback.value.length);
const charOver = computed(() => charCount.value > 500);
</script>

<template>
  <div class="fw-root">
    <!-- ── Floating button ── -->
    <button
      class="fw-trigger"
      :class="{ open: isOpen }"
      @click="toggle"
      aria-label="Leave feedback"
    >
      <span class="fw-trigger-inner">
        <svg
          v-if="!isOpen"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
          />
        </svg>
        <svg
          v-else
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
        <span class="fw-trigger-label">{{ isOpen ? "" : "Feedback" }}</span>
      </span>
    </button>

    <!-- ── Panel ── -->
    <Transition name="panel">
      <div
        v-if="isOpen"
        class="fw-panel"
        role="dialog"
        aria-label="Feedback form"
      >
        <!-- Success state -->
        <div v-if="submitted" class="fw-success">
          <div class="fw-success-icon">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h3 class="fw-success-title">Thank you!</h3>
          <p class="fw-success-msg">
            Your feedback helps us improve the KMS experience.
          </p>
          <button class="fw-close-btn" @click="toggle">Close</button>
        </div>

        <!-- Form state -->
        <div v-else class="fw-form-wrap">
          <div class="fw-header">
            <div class="fw-header-icon">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path
                  d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                />
              </svg>
            </div>
            <div>
              <h3 class="fw-title">Leave your feedback</h3>
              <p class="fw-subtitle">Help us improve this tool</p>
            </div>
          </div>

          <div class="fw-body">
            <!-- Name -->
            <div class="fw-field" :class="{ error: nameError }">
              <label class="fw-label"
                >Your name <span class="fw-req">*</span></label
              >
              <input
                v-model="name"
                type="text"
                class="fw-input"
                placeholder="e.g. Sarah K."
                @input="nameError = false"
                @keydown.enter="submit"
              />
              <span v-if="nameError" class="fw-error-msg"
                >Please enter your name</span
              >
            </div>

            <!-- Feedback -->
            <div class="fw-field" :class="{ error: feedbackError || charOver }">
              <label class="fw-label">
                Feedback <span class="fw-req">*</span>
                <span class="fw-char" :class="{ over: charOver }"
                  >{{ charCount }}/500</span
                >
              </label>
              <textarea
                v-model="feedback"
                class="fw-textarea"
                placeholder="What's working well? What could be better?"
                rows="4"
                @input="feedbackError = false"
              />
              <span v-if="feedbackError" class="fw-error-msg"
                >Please enter your feedback</span
              >
              <span v-if="charOver" class="fw-error-msg"
                >Maximum 500 characters</span
              >
            </div>

            <!-- Server error -->
            <div v-if="error" class="fw-server-error">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {{ error }}
            </div>
          </div>

          <div class="fw-footer">
            <button class="fw-cancel" @click="toggle">Cancel</button>
            <button
              class="fw-submit"
              :disabled="loading || charOver"
              @click="submit"
            >
              <svg
                v-if="loading"
                class="fw-spinner"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path
                  d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"
                />
              </svg>
              {{ loading ? "Sending…" : "Send feedback" }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ── Root & positioning ── */
.fw-root {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;
  font-family: "DM Sans", "Inter", system-ui, sans-serif;
}

/* ── Trigger button ── */
.fw-trigger {
  display: flex;
  align-items: center;
  background: #2c2a25;
  color: #fff;
  border: none;
  border-radius: 999px;
  padding: 0 1.1rem 0 0.85rem;
  height: 44px;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(44, 42, 37, 0.35);
  transition:
    background 0.15s,
    transform 0.15s,
    box-shadow 0.15s;
  white-space: nowrap;
}
.fw-trigger:hover {
  background: #1a1917;
  box-shadow: 0 6px 20px rgba(44, 42, 37, 0.45);
  transform: translateY(-1px);
}
.fw-trigger.open {
  background: #8b7355;
  padding: 0 0.85rem;
}

.fw-trigger-inner {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.fw-trigger-label {
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}

/* ── Panel ── */
.fw-panel {
  width: 340px;
  background: #fff;
  border-radius: 14px;
  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.06),
    0 8px 32px rgba(0, 0, 0, 0.12),
    0 2px 8px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  transform-origin: bottom right;
}

/* Panel transition */
.panel-enter-active {
  transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.panel-leave-active {
  transition: all 0.16s ease-in;
}
.panel-enter-from {
  opacity: 0;
  transform: scale(0.85) translateY(8px);
}
.panel-leave-to {
  opacity: 0;
  transform: scale(0.92) translateY(4px);
}

/* ── Header ── */
.fw-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1.1rem 1.25rem 0.85rem;
  border-bottom: 1px solid #f0ede6;
  background: linear-gradient(160deg, #faf9f7 0%, #f5f2ec 100%);
}

.fw-header-icon {
  width: 34px;
  height: 34px;
  background: #2c2a25;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
}

.fw-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: #2c2a25;
  margin: 0 0 0.1rem;
  line-height: 1.2;
}

.fw-subtitle {
  font-size: 0.73rem;
  color: #7a7468;
  margin: 0;
}

/* ── Body ── */
.fw-form-wrap {
  display: flex;
  flex-direction: column;
}

.fw-body {
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.fw-field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.fw-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #3d3b35;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.fw-req {
  color: #b05a3a;
  margin-left: 2px;
}

.fw-char {
  font-size: 0.68rem;
  font-weight: 400;
  color: #ccc6ba;
  transition: color 0.15s;
}
.fw-char.over {
  color: #b05a3a;
}

.fw-input,
.fw-textarea {
  font-family: inherit;
  font-size: 0.82rem;
  color: #2c2a25;
  background: #faf9f7;
  border: 1.5px solid #ddd9d1;
  border-radius: 7px;
  padding: 0.5rem 0.65rem;
  outline: none;
  transition:
    border-color 0.15s,
    box-shadow 0.15s;
  resize: none;
  width: 100%;
  box-sizing: border-box;
}

.fw-input:focus,
.fw-textarea:focus {
  border-color: #8b7355;
  box-shadow: 0 0 0 3px rgba(139, 115, 85, 0.12);
  background: #fff;
}

.fw-field.error .fw-input,
.fw-field.error .fw-textarea {
  border-color: #b05a3a;
  box-shadow: 0 0 0 3px rgba(176, 90, 58, 0.1);
}

.fw-error-msg {
  font-size: 0.7rem;
  color: #b05a3a;
  font-weight: 500;
}

.fw-server-error {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.75rem;
  color: #b05a3a;
  background: #fdf1ec;
  padding: 0.5rem 0.65rem;
  border-radius: 6px;
}

/* ── Footer ── */
.fw-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem 1rem;
  border-top: 1px solid #f0ede6;
}

.fw-cancel {
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  color: #7a7468;
  background: transparent;
  border: none;
  padding: 0.45rem 0.75rem;
  border-radius: 6px;
  cursor: pointer;
  transition:
    background 0.12s,
    color 0.12s;
}
.fw-cancel:hover {
  background: #f2ede4;
  color: #2c2a25;
}

.fw-submit {
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  color: #fff;
  background: #2c2a25;
  border: none;
  padding: 0.5rem 1.1rem;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  transition:
    background 0.12s,
    transform 0.12s;
}
.fw-submit:hover:not(:disabled) {
  background: #8b7355;
  transform: translateY(-1px);
}
.fw-submit:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

/* Spinner animation */
.fw-spinner {
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ── Success state ── */
.fw-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 1.5rem;
  text-align: center;
  gap: 0.5rem;
}

.fw-success-icon {
  width: 52px;
  height: 52px;
  background: linear-gradient(135deg, #2c2a25 0%, #8b7355 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-bottom: 0.25rem;
  animation: pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes pop {
  from {
    transform: scale(0.5);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.fw-success-title {
  font-size: 1rem;
  font-weight: 700;
  color: #2c2a25;
  margin: 0;
}

.fw-success-msg {
  font-size: 0.8rem;
  color: #7a7468;
  margin: 0 0 0.5rem;
  line-height: 1.5;
}

.fw-close-btn {
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  color: #fff;
  background: #2c2a25;
  border: none;
  padding: 0.5rem 1.5rem;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 0.25rem;
  transition: background 0.12s;
}
.fw-close-btn:hover {
  background: #8b7355;
}
</style>
