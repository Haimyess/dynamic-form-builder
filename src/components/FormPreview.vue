<script setup lang="ts">
import { ref, computed } from "vue";
import Select from "primevue/select";
import Textarea from "primevue/textarea";
import FileUpload from "primevue/fileupload";
import Button from "primevue/button";
import Dialog from "primevue/dialog";
import InputText from "primevue/inputtext";
import type {
  FormSchema,
  FormField,
  FormSection,
  ConditionalLogic,
} from "../types/schema";

const props = defineProps<{ schema: FormSchema }>();

// ── Form values ───────────────────────────────────────────────
const formValues = ref<Record<string, unknown>>({});

// ── Multi-value lists ─────────────────────────────────────────
const ahIds = ref<string[]>([""]);
const ticketIds = ref<string[]>([""]);

function addAhId() {
  ahIds.value.push("");
}
function removeAhId(i: number) {
  if (ahIds.value.length > 1) ahIds.value.splice(i, 1);
}
function addTicketId() {
  ticketIds.value.push("");
}
function removeTicketId(i: number) {
  if (ticketIds.value.length > 1) ticketIds.value.splice(i, 1);
}

// ── Conditional logic ─────────────────────────────────────────
function evaluateLogic(logic: ConditionalLogic): boolean {
  const results = logic.conditions.map((cond) => {
    const val = formValues.value[cond.field];
    const strVal = String(val ?? "").toLowerCase();
    const condVal = String(cond.value ?? "").toLowerCase();
    switch (cond.op) {
      case "eq":
        return String(val) === String(cond.value);
      case "neq":
        return String(val) !== String(cond.value);
      case "contains":
        return strVal.includes(condVal);
      case "notContains":
        return !strVal.includes(condVal);
      case "gt":
        return Number(val) > Number(cond.value);
      case "lt":
        return Number(val) < Number(cond.value);
      case "empty":
        return !val || val === "";
      case "notEmpty":
        return !!val && val !== "";
      default:
        return true;
    }
  });
  return logic.operator === "AND"
    ? results.every(Boolean)
    : results.some(Boolean);
}

function isFieldVisible(field: FormField): boolean {
  if (!field.visibleIf) return true;
  return evaluateLogic(field.visibleIf);
}

function isSectionVisible(section: FormSection): boolean {
  if (!section.visibleIf) return true;
  return evaluateLogic(section.visibleIf);
}

function isFieldRequired(field: FormField): boolean {
  if (field.required) return true;
  if (!field.requiredIf) return false;
  return evaluateLogic(field.requiredIf);
}

function getFieldOptions(field: FormField) {
  if (!field.dynamicOptions) return field.options ?? [];
  const depValue = String(
    formValues.value[field.dynamicOptions.dependsOn] ?? "",
  );
  return field.dynamicOptions.map[depValue] ?? field.options ?? [];
}

// ── Impact config ─────────────────────────────────────────────
const IMPACT_OPTIONS = [
  {
    value: "blocks_case",
    dot: "#ef4444",
    label: "Agent cannot resolve the case",
    desc: "The missing or wrong information prevents completing the process. There is no workaround.",
  },
  {
    value: "risk_mishandling",
    dot: "#f59e0b",
    label: "Agent may handle the case incorrectly",
    desc: "The information exists but is misleading. An agent following it could make the wrong decision.",
  },
  {
    value: "causes_rework",
    dot: "#eab308",
    label: "Agent needs extra steps to work around it",
    desc: "The guide has a gap or error but the agent can still resolve the case with extra effort or by asking a colleague.",
  },
  {
    value: "quality_only",
    dot: "#3b82f6",
    label: "Affects quality but not the outcome",
    desc: "The case gets resolved correctly, but the guide has outdated screenshots, wrong labels, translation issues, or unclear wording.",
  },
  {
    value: "suggestion",
    dot: "#9ca3af",
    label: "Nice to have / suggestion",
    desc: "No active cases are affected. This is an improvement idea or a minor inconsistency.",
  },
];

const selectedImpact = ref("");
const selectedImpactObj = computed(
  () => IMPACT_OPTIONS.find((o) => o.value === selectedImpact.value) ?? null,
);

const FREQUENCY_OPTIONS = [
  {
    value: "first_time",
    label: "First time I see this",
    desc: "This is the first time I noticed this issue.",
  },
  {
    value: "seen_before",
    label: "I've seen this before",
    desc: "I have encountered this issue in previous cases.",
  },
  {
    value: "multiple_agents",
    label: "Multiple agents are hitting this",
    desc: "Other agents have also reported or asked about this.",
  },
];

const TRIGGER_OPTIONS = [
  {
    value: "live_case",
    label: "Live customer case",
    desc: "Found while handling a real customer case.",
  },
  {
    value: "qa_review",
    label: "QA / team review",
    desc: "Found during an internal quality or audit session.",
  },
  {
    value: "training",
    label: "Training / onboarding",
    desc: "Found while training or onboarding a new agent.",
  },
];

const selectedFrequency = ref("");
const selectedTrigger = ref("");
const selectedFrequencyObj = computed(
  () =>
    FREQUENCY_OPTIONS.find((o) => o.value === selectedFrequency.value) ?? null,
);
const selectedTriggerObj = computed(
  () => TRIGGER_OPTIONS.find((o) => o.value === selectedTrigger.value) ?? null,
);

// ── Description placeholder by issue type ───────────────────
const DESCRIPTION_PLACEHOLDERS: Record<string, string> = {
  missing_information:
    "e.g. Step 4 doesn't mention that the customer needs to verify their phone number before proceeding. Without this step, agents get stuck.",
  incorrect_information:
    "e.g. Step 3 says to click 'Reset Password' but the button was renamed to 'Send Temporary Password' in the new Back Office.",
  unclear_flow:
    "e.g. The decision point at step 2 says 'if the account is locked' but doesn't specify which type of lock — MFA lock and security lock require different actions.",
  outdated_information:
    "e.g. Screenshot 2 shows the old Back Office layout. The 'Release Online Lock' button has moved to a different tab in the current version.",
  add_new_text:
    "e.g. We need a canned response for customers who contact us after receiving a 'suspicious activity' email. Currently agents write it from scratch each time.",
  new_rising_issue:
    "e.g. In the last two weeks we've had 15+ cases where customers can't log in after the new MFA enforcement rollout. The guide doesn't cover this scenario yet.",
  technical_system:
    "e.g. The Autologger 8415 link in step 5 returns a 404 error. It seems the autologger was renumbered but the guide wasn't updated.",
};

const DEFAULT_DESCRIPTION_PLACEHOLDER =
  "Describe what is wrong and, if you know it, what the correct information should be. Stick to facts.";

function getDescriptionPlaceholder(): string {
  const issueType = String(formValues.value["issue_type"] ?? "");
  return DESCRIPTION_PLACEHOLDERS[issueType] ?? DEFAULT_DESCRIPTION_PLACEHOLDER;
}

// ── Submit / Result modal ─────────────────────────────────────
const submitted = ref(false);
const showModal = ref(false);

function handleSubmit() {
  submitted.value = true;
  showModal.value = true;
}

function handleReset() {
  formValues.value = {};
  selectedImpact.value = "";
  ahIds.value = [""];
  ticketIds.value = [""];
  submitted.value = false;
  showModal.value = false;
}

// ── KMS mock data for the dashboard table ─────────────────────
const mockRows = [
  {
    id: 1,
    item: "Unable to Access Account",
    team: "CC",
    reporter: "Wendy H.",
    impact: "blocks_case",
    dot: "#ef4444",
    impactLabel: "Blocks case",
    status: "In Progress",
    statusClass: "sprog",
  },
  {
    id: 2,
    item: "List of Statements",
    team: "CC",
    reporter: "Carlos M.",
    impact: "risk_mishandling",
    dot: "#f59e0b",
    impactLabel: "Misleading",
    status: "New",
    statusClass: "snew",
  },
  {
    id: 3,
    item: "KYC Document Guide",
    team: "KYC",
    reporter: "Ana L.",
    impact: "quality_only",
    dot: "#3b82f6",
    impactLabel: "Quality only",
    status: "New",
    statusClass: "snew",
  },
  {
    id: 4,
    item: "MFA Procedures",
    team: "KYC",
    reporter: "Priya S.",
    impact: "causes_rework",
    dot: "#eab308",
    impactLabel: "Causes rework",
    status: "New",
    statusClass: "snew",
  },
  {
    id: 5,
    item: "Payments Transfer Guide",
    team: "Payments",
    reporter: "Tom R.",
    impact: "suggestion",
    dot: "#9ca3af",
    impactLabel: "Suggestion",
    status: "Resolved",
    statusClass: "sdone",
  },
];

const selectedRow = ref(1);

// Tooltip for screenshot zone button
const showTooltip = ref(false);
</script>

<template>
  <div class="preview-root">
    <!-- ── FORM VIEW ── -->
    <div v-if="!submitted" class="preview-card">
      <div class="preview-header">
        <h1 class="preview-title">{{ schema.title }}</h1>
        <p v-if="schema.description" class="preview-description">
          {{ schema.description }}
        </p>
      </div>

      <div class="preview-sections">
        <template v-for="section in schema.sections" :key="section.id">
          <div v-if="isSectionVisible(section)" class="preview-section">
            <div v-if="section.title" class="section-header">
              <h2 class="section-title">{{ section.title }}</h2>
              <p v-if="section.description" class="section-desc">
                {{ section.description }}
              </p>
            </div>

            <!-- Special: Impact section -->
            <div v-if="section.id === 'sec-impact'" class="impact-section">
              <!-- Frequency -->
              <!-- <div class="triaje-field">
                <label class="field-label"
                  >How often have you seen this?
                  <span class="req">*</span></label
                >
                <Select
                  v-model="selectedFrequency"
                  :options="FREQUENCY_OPTIONS"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Select frequency"
                  class="field-input"
                />
                <div v-if="selectedFrequencyObj" class="select-desc">
                  {{ selectedFrequencyObj.desc }}
                </div>
              </div> -->

              <!-- Trigger -->
              <div class="triaje-field">
                <label class="field-label"
                  >How did you find this? <span class="req">*</span></label
                >
                <Select
                  v-model="selectedTrigger"
                  :options="TRIGGER_OPTIONS"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Select trigger"
                  class="field-input"
                />
                <div v-if="selectedTriggerObj" class="select-desc">
                  {{ selectedTriggerObj.desc }}
                </div>
              </div>

              <!-- Impact -->
              <div class="triaje-field">
                <label class="field-label"
                  >What happens if an agent follows the guide as it is today?
                  <span class="req">*</span></label
                >
                <p class="impact-hint">
                  Pick based on what is happening <em>now</em>, not how
                  important you think the topic is.
                </p>
                <Select
                  v-model="selectedImpact"
                  :options="IMPACT_OPTIONS"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Select impact"
                  class="field-input"
                >
                  <template #option="{ option }">
                    <div class="impact-option-item">
                      <span
                        class="impact-dot-sm"
                        :style="{ background: option.dot }"
                      ></span>
                      <span>{{ option.label }}</span>
                    </div>
                  </template>
                  <template #value="{ value }">
                    <div v-if="value" class="impact-option-item">
                      <span
                        class="impact-dot-sm"
                        :style="{
                          background: IMPACT_OPTIONS.find(
                            (o) => o.value === value,
                          )?.dot,
                        }"
                      ></span>
                      <span>{{
                        IMPACT_OPTIONS.find((o) => o.value === value)?.label
                      }}</span>
                    </div>
                    <span v-else style="color: #999891">Select impact</span>
                  </template>
                </Select>
                <div v-if="selectedImpactObj" class="select-desc">
                  {{ selectedImpactObj.desc }}
                </div>
              </div>
            </div>

            <!-- Special: Evidence section -->
            <div
              v-else-if="section.id === 'sec-evidence'"
              class="evidence-section"
            >
              <div class="evidence-row">
                <div class="evidence-upload">
                  <FileUpload
                    mode="basic"
                    :auto="false"
                    class="field-input"
                    chooseLabel="Attach a file"
                  />
                </div>
                <div class="screenshot-zone-wrap">
                  <button
                    class="screenshot-zone-btn"
                    @mouseenter="showTooltip = true"
                    @mouseleave="showTooltip = false"
                  >
                    <i class="pi pi-camera" style="font-size: 0.8rem" />
                    <span>Screenshot</span>
                  </button>
                  <div v-if="showTooltip" class="screenshot-tooltip">
                    Area screenshot — coming soon.<br />We haven't forgotten
                    this one 👀
                  </div>
                </div>
              </div>
              <!-- <p class="evidence-hint">
                Use a screenshot to show the exact location in the article
              </p> -->

              <!-- AH ID + Ticket — parallel -->
              <div class="multi-parallel">
                <div class="multi-field">
                  <label class="field-label"
                    >AH ID <span class="optional">optional</span></label
                  >
                  <div class="multi-list">
                    <div v-for="(_, i) in ahIds" :key="i" class="multi-row">
                      <InputText
                        v-model="ahIds[i]"
                        placeholder="e.g. AH-00123456"
                        class="multi-input"
                      />
                      <button
                        v-if="ahIds.length > 1"
                        class="multi-remove"
                        @click="removeAhId(i)"
                        title="Remove"
                      >
                        <i class="pi pi-times" style="font-size: 0.6rem" />
                      </button>
                    </div>
                  </div>
                  <button class="multi-add" @click="addAhId">
                    <i class="pi pi-plus" style="font-size: 0.6rem" /> Add AH ID
                  </button>
                </div>

                <div class="multi-field">
                  <label class="field-label"
                    >Ticket / Case No.
                    <span class="optional">optional</span></label
                  >
                  <div class="multi-list">
                    <div v-for="(_, i) in ticketIds" :key="i" class="multi-row">
                      <InputText
                        v-model="ticketIds[i]"
                        placeholder="e.g. INC-00123456"
                        class="multi-input"
                      />
                      <button
                        v-if="ticketIds.length > 1"
                        class="multi-remove"
                        @click="removeTicketId(i)"
                        title="Remove"
                      >
                        <i class="pi pi-times" style="font-size: 0.6rem" />
                      </button>
                    </div>
                  </div>
                  <button class="multi-add" @click="addTicketId">
                    <i class="pi pi-plus" style="font-size: 0.6rem" /> Add
                    ticket
                  </button>
                </div>
              </div>
            </div>

            <!-- Default fields -->
            <div v-else class="fields-grid">
              <template v-for="field in section.fields" :key="field.id">
                <div
                  v-if="isFieldVisible(field)"
                  class="field-wrapper"
                  :style="{ gridColumn: `span ${field.colSpan ?? 12}` }"
                >
                  <label class="field-label">
                    {{ field.label }}
                    <span v-if="isFieldRequired(field)" class="req">*</span>
                  </label>

                  <Textarea
                    v-if="field.type === 'textarea'"
                    v-model="(formValues as any)[field.id]"
                    :placeholder="
                      field.id === 'description'
                        ? getDescriptionPlaceholder()
                        : (field.placeholder ?? '')
                    "
                    class="field-input"
                    rows="4"
                    autoResize
                  />

                  <Select
                    v-else-if="field.type === 'select'"
                    v-model="(formValues as any)[field.id]"
                    :options="getFieldOptions(field)"
                    optionLabel="label"
                    optionValue="value"
                    :placeholder="field.placeholder ?? 'Choose one'"
                    class="field-input"
                  />

                  <InputText
                    v-else
                    v-model="(formValues as any)[field.id]"
                    :placeholder="field.placeholder ?? ''"
                    class="field-input"
                  />

                  <p v-if="field.helpText" class="field-help">
                    {{ field.helpText }}
                  </p>
                </div>
              </template>
            </div>
          </div>
        </template>
      </div>

      <div class="preview-footer">
        <Button
          :label="schema.submitLabel ?? 'Submit'"
          @click="handleSubmit"
          class="submit-btn"
          fluid
        />
      </div>
    </div>

    <!-- ── RESULT VIEW (outside modal trigger) ── -->
    <div v-if="submitted && !showModal" class="result-back">
      <Button
        label="View how it looks in KMS"
        icon="pi pi-eye"
        @click="showModal = true"
        class="view-kms-btn"
      />
      <Button
        label="Submit another"
        icon="pi pi-arrow-left"
        text
        @click="handleReset"
        class="reset-btn"
      />
    </div>

    <!-- ── KMS DASHBOARD MODAL ── -->
    <Dialog
      v-model:visible="showModal"
      modal
      :closable="true"
      :style="{ width: '900px', maxHeight: '90vh', padding: 0 }"
      :contentStyle="{ padding: 0, overflow: 'hidden', borderRadius: '12px' }"
      :pt="{
        root: { style: 'border-radius: 12px; overflow: hidden;' },
        header: { style: 'display: none' },
        content: { style: 'padding: 0; border-radius: 12px;' },
      }"
    >
      <div class="kms-modal">
        <!-- Topbar -->
        <div class="kms-topbar">
          <i
            class="pi pi-th-large"
            style="font-size: 0.75rem; color: #4a8fc4"
          />
          <span class="kms-logo">KMS Lighthouse</span>
          <div class="kms-sep"></div>
          <div class="kms-nav">
            <span class="kms-nav-item">Reports</span>
            <span class="kms-nav-item active">Feedback</span>
            <span class="kms-nav-item">Workflow</span>
          </div>
          <div class="kms-topbar-right">
            <i class="pi pi-bell" style="font-size: 0.75rem; color: #4a6a85" />
            <div class="kms-avatar">HY</div>
            <button class="kms-close" @click="showModal = false">
              <i class="pi pi-times" style="font-size: 0.7rem" />
            </button>
          </div>
        </div>

        <div class="kms-body">
          <!-- Table -->
          <div class="kms-table-col">
            <div class="kms-filters">
              <span class="kms-filter-pill active">New, In Progress</span>
              <span class="kms-filter-pill">Assignee: Me</span>
              <span class="kms-filter-pill">Team: All</span>
            </div>
            <div class="kms-thead">
              <span class="kms-th">Item</span>
              <span class="kms-th">Team</span>
              <span class="kms-th">Reporter</span>
              <span class="kms-th">Impact</span>
              <span class="kms-th">Status</span>
            </div>
            <div class="kms-trows">
              <div
                v-for="row in mockRows"
                :key="row.id"
                :class="['kms-tr', { 'kms-tr-sel': selectedRow === row.id }]"
                @click="selectedRow = row.id"
              >
                <span class="kms-td">{{ row.item }}</span>
                <span class="kms-td">
                  <span
                    :class="[
                      'kms-team-tag',
                      `kms-t${row.team.toLowerCase().replace(' ', '')}`,
                    ]"
                    >{{ row.team }}</span
                  >
                </span>
                <span class="kms-td kms-dim">{{ row.reporter }}</span>
                <span class="kms-td">
                  <span class="kms-irow">
                    <span
                      class="kms-dot"
                      :style="{ background: row.dot }"
                    ></span>
                    <span class="kms-ilabel">{{ row.impactLabel }}</span>
                  </span>
                </span>
                <span class="kms-td">
                  <span :class="['kms-stag', row.statusClass]">{{
                    row.status
                  }}</span>
                </span>
              </div>
            </div>
          </div>

          <!-- Sidebar -->
          <div class="kms-sidebar">
            <div class="kms-sb-head">
              <div class="kms-sb-ids">
                Feedback ID: 1565892 · Item ID: 10411
              </div>
              <div class="kms-sb-title">
                Unable to Access My Payoneer Account
              </div>
              <div class="kms-sb-status-row">
                <div class="kms-sb-status">
                  <span class="kms-status-dot"></span>In Progress
                </div>
                <button class="kms-btn-res">Mark as Resolved</button>
              </div>
              <div class="kms-sb-who">
                <div class="kms-mini-av">HY</div>
                Haim Yeshurun
              </div>
            </div>

            <div class="kms-sb-data">
              <div class="kms-kv-row">
                <div class="kms-kv">
                  <span class="kms-kl">Frequency</span>
                  <span class="kms-vv">{{
                    FREQUENCY_OPTIONS.find((o) => o.value === selectedFrequency)
                      ?.label || "—"
                  }}</span>
                </div>
              </div>
              <div class="kms-kv-row">
                <div class="kms-kv">
                  <span class="kms-kl">Impact</span>
                  <span
                    v-if="selectedImpactObj"
                    class="kms-ibadge"
                    style="margin-top: 2px"
                  >
                    <span
                      class="kms-dot"
                      :style="{ background: selectedImpactObj.dot }"
                    ></span>
                    {{ selectedImpactObj.label }}
                  </span>
                  <span v-else class="kms-vv" style="color: #ccc6ba">—</span>
                </div>
                <div class="kms-kv" style="margin-left: 12px">
                  <span class="kms-kl">Trigger</span>
                  <span class="kms-vv">{{
                    TRIGGER_OPTIONS.find((o) => o.value === selectedTrigger)
                      ?.label || "—"
                  }}</span>
                </div>
              </div>
              <div class="kms-kv">
                <span class="kms-kl">Issue type</span>
                <span class="kms-vv">{{
                  schema.sections[0]?.fields[0] &&
                  (formValues["issue_type"]
                    ? (schema.sections[0].fields[0].options?.find(
                        (o: any) => o.value === formValues["issue_type"],
                      )?.label ?? String(formValues["issue_type"]))
                    : "—")
                }}</span>
              </div>
              <div class="kms-kv">
                <span class="kms-kl">Description</span>
                <span
                  class="kms-vv"
                  style="color: var(--color-text-secondary)"
                  >{{ formValues["description"] || "—" }}</span
                >
              </div>
              <div v-if="ahIds.filter((v) => v.trim()).length" class="kms-kv">
                <span class="kms-kl">AH IDs</span>
                <div class="kms-refpills">
                  <span
                    v-for="id in ahIds.filter((v) => v.trim())"
                    :key="id"
                    class="kms-refpill"
                    >{{ id }}</span
                  >
                </div>
              </div>
              <div
                v-if="ticketIds.filter((v) => v.trim()).length"
                class="kms-kv"
              >
                <span class="kms-kl">Ticket numbers</span>
                <div class="kms-refpills">
                  <span
                    v-for="id in ticketIds.filter((v) => v.trim())"
                    :key="id"
                    class="kms-refpill"
                    >{{ id }}</span
                  >
                </div>
              </div>
            </div>

            <div class="kms-sb-shot">
              <span class="kms-kl">Screenshot</span>
              <div class="kms-shot-box">
                <i
                  class="pi pi-image"
                  style="font-size: 1.2rem; color: var(--color-text-secondary)"
                />
              </div>
            </div>

            <div class="kms-sb-act">
              <div class="kms-act-title">Activity</div>
              <textarea
                class="kms-cbox"
                rows="2"
                placeholder="Add a comment..."
              ></textarea>
              <div class="kms-feed">
                <div class="kms-ai">
                  <span class="kms-ai-who"
                    >Haim Yeshurun
                    <span class="kms-ai-when">· 1 hour ago</span></span
                  >
                  <span class="kms-ai-msg"
                    >Hi Wendy,<br />Thanks for the feedback, we'll look into
                    this asap.<br />Best, Haim</span
                  >
                </div>
                <div class="kms-ai-sys">
                  <div class="kms-ai-dot"></div>
                  <span>Moved to In Progress · 1 hour ago</span>
                </div>
                <div class="kms-ai-sys">
                  <div class="kms-ai-dot"></div>
                  <span>Assigned to Haim Yeshurun · 1 hour ago</span>
                </div>
                <div class="kms-ai-sys">
                  <div class="kms-ai-dot"></div>
                  <span
                    >Subject changed to "Under review by Knowledge" · 2 hours
                    ago</span
                  >
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal footer -->
        <div class="kms-modal-footer">
          <span class="kms-footer-note"
            >This is a preview of how your feedback appears in KMS
            Lighthouse</span
          >
          <Button
            label="Submit another"
            icon="pi pi-arrow-left"
            text
            size="small"
            @click="handleReset"
          />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<style scoped>
/* ── Preview root ── */
.preview-root {
  min-height: 100%;
  padding: 2rem;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

/* ── Form card ── */
.preview-card {
  background: #fff;
  border-radius: 12px;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.06),
    0 4px 16px rgba(0, 0, 0, 0.04);
  width: 100%;
  max-width: 480px;
  padding: 2rem;
  border: 1px solid #ece9e2;
}

.preview-header {
  text-align: center;
  margin-bottom: 1.75rem;
}
.preview-logo-placeholder {
  display: flex;
  justify-content: center;
  margin-bottom: 0.5rem;
}
.preview-title {
  font-size: 1.05rem;
  font-weight: 600;
  color: #2c2a25;
  margin: 0.25rem 0 0;
}
.preview-description {
  font-size: 0.82rem;
  color: #7a7468;
  margin: 0.35rem 0 0;
}

.preview-sections {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.preview-section {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.section-header {
  margin-bottom: 0.25rem;
}
.section-title {
  font-size: 0.78rem;
  font-weight: 600;
  color: #7a7468;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 0;
}
.section-desc {
  font-size: 0.75rem;
  color: #999891;
  margin: 0.2rem 0 0;
  line-height: 1.4;
}

/* Fields grid */
.fields-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 0.75rem;
}
.field-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.field-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: #3d3b35;
}
.req {
  color: #b05a3a;
  margin-left: 2px;
}
.optional {
  font-weight: 400;
  color: #999891;
  font-size: 0.7rem;
  margin-left: 4px;
}
.field-help {
  font-size: 0.72rem;
  color: #999891;
  margin: 0;
}
.field-input {
  width: 100% !important;
}
:deep(.field-input.p-inputtext) {
  font-size: 0.85rem;
  padding: 0.45rem 0.65rem;
  border-color: #ddd9d1;
  border-radius: 6px;
  background: #faf9f7;
}
:deep(.field-input.p-inputtext:focus) {
  border-color: #8b7355;
  box-shadow: 0 0 0 2px rgba(139, 115, 85, 0.12);
}
:deep(.field-input .p-select-label) {
  font-size: 0.85rem;
}
:deep(.field-input.p-textarea) {
  font-size: 0.85rem;
  border-color: #ddd9d1;
  border-radius: 6px;
  background: #faf9f7;
}

/* ── Impact / triaje section ── */
.impact-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.triaje-field {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.impact-hint {
  font-size: 0.73rem;
  color: #7a7468;
  margin: 0;
  font-style: italic;
}
.select-desc {
  font-size: 0.73rem;
  color: #7a7468;
  background: #f7f6f3;
  border: 1px solid #ece9e2;
  border-radius: 5px;
  padding: 0.4rem 0.6rem;
  line-height: 1.4;
  animation: fadeIn 0.15s ease;
}
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-3px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.impact-option-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.impact-dot-sm {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* ── Multi-field parallel ── */
.multi-parallel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  margin-top: 1rem;
}

/* ── Multi-field ── */
.multi-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.multi-list {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.multi-row {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
:deep(.multi-input.p-inputtext) {
  flex: 1;
  font-size: 0.82rem;
  padding: 0.4rem 0.6rem;
  border-color: #ddd9d1;
  border-radius: 6px;
  background: #faf9f7;
}
.multi-remove {
  width: 24px;
  height: 24px;
  border-radius: 5px;
  border: 1px solid #ddd9d1;
  background: transparent;
  color: #999891;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.12s;
}
.multi-remove:hover {
  border-color: #b05a3a;
  color: #b05a3a;
  background: #fdf1ec;
}
.multi-add {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: #7a7468;
  background: transparent;
  border: 1px dashed #ddd9d1;
  border-radius: 5px;
  padding: 0.35rem 0.7rem;
  cursor: pointer;
  width: fit-content;
  transition: all 0.12s;
}
.multi-add:hover {
  border-color: #8b7355;
  color: #8b7355;
  background: #faf9f7;
}

/* ── Evidence section ── */
.evidence-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.evidence-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.evidence-upload {
  flex: 1;
}
.evidence-hint {
  font-size: 0.72rem;
  color: #999891;
  margin: 0;
}
.screenshot-zone-wrap {
  position: relative;
  flex-shrink: 0;
}
.screenshot-zone-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  font-weight: 500;
  color: #3d3b35;
  background: #f7f6f3;
  border: 1px solid #ddd9d1;
  border-radius: 6px;
  padding: 0.42rem 0.75rem;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background 0.12s,
    border-color 0.12s;
}
.screenshot-zone-btn:hover {
  background: #f0ede6;
  border-color: #c4bfb8;
}
.screenshot-zone-btn i {
  color: #7a7468;
}
.screenshot-tooltip {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  background: #2c2a25;
  color: #fff;
  font-size: 0.72rem;
  padding: 0.45rem 0.65rem;
  border-radius: 6px;
  white-space: nowrap;
  z-index: 10;
  line-height: 1.5;
  pointer-events: none;
}
.screenshot-tooltip::after {
  content: "";
  position: absolute;
  top: 100%;
  right: 14px;
  border: 4px solid transparent;
  border-top-color: #2c2a25;
}

/* ── Submit ── */
.preview-footer {
  margin-top: 1.75rem;
}
:deep(.submit-btn.p-button) {
  background: #8b7355 !important;
  border-color: #8b7355 !important;
  border-radius: 6px;
  font-size: 0.87rem;
  font-weight: 500;
  padding: 0.65rem;
}
:deep(.submit-btn.p-button:hover) {
  background: #7a6348 !important;
  border-color: #7a6348 !important;
}

/* ── Result back ── */
.result-back {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 3rem;
}
:deep(.view-kms-btn.p-button) {
  background: #2c2a25 !important;
  border-color: #2c2a25 !important;
}

/* ══════════════════════════════════════════
   KMS MODAL
   ══════════════════════════════════════════ */
:deep(.p-dialog .p-dialog-content) {
  padding: 0 !important;
}
:deep(.p-dialog-header) {
  display: none !important;
}

.kms-modal {
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
}

.kms-topbar {
  background: #0f1a27;
  padding: 0 16px;
  height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.kms-logo {
  font-size: 11px;
  font-weight: 600;
  color: #4a8fc4;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.kms-sep {
  width: 0.5px;
  height: 14px;
  background: rgba(255, 255, 255, 0.1);
  margin: 0 2px;
}
.kms-nav {
  display: flex;
  gap: 2px;
}
.kms-nav-item {
  font-size: 10px;
  color: #4a6a85;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
}
.kms-nav-item.active {
  background: rgba(74, 143, 196, 0.15);
  color: #4a8fc4;
}
.kms-topbar-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
.kms-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #1c3a56;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 8px;
  font-weight: 600;
  color: #4a8fc4;
}
.kms-close {
  background: transparent;
  border: none;
  color: #4a6a85;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 4px;
}
.kms-close:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.kms-body {
  display: flex;
  height: 480px;
  overflow: hidden;
}

/* KMS Table */
.kms-table-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-right: 0.5px solid #e8e6e1;
  min-width: 0;
}
.kms-filters {
  padding: 8px 12px;
  border-bottom: 0.5px solid #e8e6e1;
  display: flex;
  gap: 5px;
  align-items: center;
  background: #faf9f7;
}
.kms-filter-pill {
  font-size: 9px;
  border: 0.5px solid #ddd9d1;
  border-radius: 20px;
  padding: 2px 8px;
  color: #7a7468;
  cursor: pointer;
  background: #fff;
}
.kms-filter-pill.active {
  background: #dbeafe;
  border-color: #85b7eb;
  color: #1e40af;
}
.kms-thead {
  display: grid;
  grid-template-columns: 2fr 0.65fr 0.9fr 1.1fr 0.75fr;
  padding: 5px 12px;
  border-bottom: 0.5px solid #e8e6e1;
  background: #faf9f7;
}
.kms-th {
  font-size: 8.5px;
  font-weight: 600;
  color: #7a7468;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.kms-trows {
  flex: 1;
  overflow-y: auto;
}
.kms-tr {
  display: grid;
  grid-template-columns: 2fr 0.65fr 0.9fr 1.1fr 0.75fr;
  padding: 7px 12px;
  border-bottom: 0.5px solid #f0ede6;
  cursor: pointer;
  align-items: center;
  transition: background 0.1s;
}
.kms-tr:hover {
  background: #faf9f7;
}
.kms-tr-sel {
  background: rgba(55, 138, 221, 0.05);
  border-left: 2px solid #378add;
}
.kms-td {
  font-size: 10px;
  color: #2c2a25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-right: 6px;
}
.kms-dim {
  color: #7a7468;
}
.kms-team-tag {
  font-size: 8.5px;
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 600;
  display: inline-block;
}
.kms-tcc {
  background: #dbeafe;
  color: #1e40af;
}
.kms-tkyc {
  background: #dcfce7;
  color: #166534;
}
.kms-tpayments {
  background: #fef3c7;
  color: #92400e;
}
.kms-irow {
  display: flex;
  align-items: center;
  gap: 3px;
}
.kms-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
.dr {
  background: #ef4444;
}
.kms-ilabel {
  font-size: 9px;
}
.kms-stag {
  font-size: 8.5px;
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 500;
}
.snew {
  background: #fef3c7;
  color: #92400e;
}
.sprog {
  background: #dbeafe;
  color: #1e40af;
}
.sdone {
  background: #dcfce7;
  color: #166534;
}

/* KMS Sidebar */
.kms-sidebar {
  width: 256px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.kms-sb-head {
  padding: 12px 14px;
  border-bottom: 0.5px solid #e8e6e1;
  flex-shrink: 0;
}
.kms-sb-ids {
  font-size: 9px;
  color: #7a7468;
  margin-bottom: 3px;
}
.kms-sb-title {
  font-size: 13px;
  font-weight: 600;
  color: #2c2a25;
  line-height: 1.3;
  margin-bottom: 8px;
}
.kms-sb-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
}
.kms-sb-status {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
  color: #7a7468;
}
.kms-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3b82f6;
  flex-shrink: 0;
}
.kms-btn-res {
  font-size: 9px;
  padding: 3px 9px;
  border-radius: 5px;
  border: 0.5px solid #85b7eb;
  background: #dbeafe;
  color: #1e40af;
  cursor: pointer;
  font-weight: 500;
}
.kms-sb-who {
  font-size: 9.5px;
  color: #7a7468;
  display: flex;
  align-items: center;
  gap: 4px;
}
.kms-mini-av {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #dbeafe;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 7px;
  font-weight: 600;
  color: #1e40af;
}

.kms-sb-data {
  padding: 10px 14px;
  border-bottom: 0.5px solid #e8e6e1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}
.kms-kv-row {
  display: flex;
  gap: 8px;
}
.kms-kv {
  display: flex;
  flex-direction: column;
  gap: 1.5px;
}
.kms-kl {
  font-size: 8.5px;
  color: #7a7468;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.kms-vv {
  font-size: 10px;
  color: #2c2a25;
  line-height: 1.4;
}
.kms-ibadge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 8.5px;
  padding: 2px 7px;
  border-radius: 8px;
  font-weight: 500;
  background: #fee2e2;
  color: #991b1b;
  margin-top: 2px;
}
.kms-refpills {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: 1px;
}
.kms-refpill {
  font-size: 8.5px;
  padding: 2px 6px;
  border-radius: 5px;
  background: #f2ede4;
  border: 0.5px solid #ddd9d1;
  color: #7a7468;
}

.kms-sb-shot {
  padding: 8px 14px;
  border-bottom: 0.5px solid #e8e6e1;
  flex-shrink: 0;
}
.kms-shot-box {
  width: 100%;
  height: 46px;
  background: #faf9f7;
  border: 0.5px solid #ece9e2;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 4px;
}

.kms-sb-act {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 8px 14px;
  overflow: hidden;
  min-height: 0;
}
.kms-act-title {
  font-size: 10px;
  font-weight: 600;
  color: #2c2a25;
  margin-bottom: 5px;
}
.kms-cbox {
  width: 100%;
  font-size: 9.5px;
  padding: 5px 7px;
  border: 0.5px solid #ddd9d1;
  border-radius: 5px;
  background: #faf9f7;
  color: #7a7468;
  margin-bottom: 5px;
  resize: none;
  font-family: inherit;
}
.kms-feed {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.kms-ai {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.kms-ai-who {
  font-size: 9px;
  color: #2c2a25;
  font-weight: 600;
}
.kms-ai-when {
  font-weight: 400;
  color: #7a7468;
}
.kms-ai-msg {
  font-size: 9px;
  color: #2c2a25;
  line-height: 1.5;
}
.kms-ai-sys {
  display: flex;
  align-items: flex-start;
  gap: 4px;
}
.kms-ai-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #ddd9d1;
  flex-shrink: 0;
  margin-top: 4px;
}
.kms-ai-sys span {
  font-size: 8.5px;
  color: #7a7468;
  line-height: 1.4;
}

.kms-modal-footer {
  padding: 8px 16px;
  border-top: 0.5px solid #e8e6e1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #faf9f7;
  flex-shrink: 0;
}
.kms-footer-note {
  font-size: 9.5px;
  color: #7a7468;
  font-style: italic;
}
</style>
