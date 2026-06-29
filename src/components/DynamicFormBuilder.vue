<script setup lang="ts">
import { ref } from "vue";
import { useStorage } from "@vueuse/core";
import Splitter from "primevue/splitter";
import SplitterPanel from "primevue/splitterpanel";
import FormPreview from "./FormPreview.vue";
import FormBuilder from "./FormBuilder.vue";
import type { FormSchema, FormField } from "../types/schema";
import FeedbackWidget from "./FeedbackWidget.vue";

const BASE_SCHEMA: FormSchema = {
  title: "KMS Lighthouse – Feedback Form",
  description: "Lets improve our CJPedia together",
  submitLabel: "Submit Feedback",
  sections: [
    {
      id: "sec-issue",
      title: "What is the problem?",
      fields: [
        {
          id: "issue_type",
          type: "select",
          label: "Issue Type",
          placeholder: "Select the type of issue",
          required: true,
          colSpan: 12,
          options: [
            { label: "Missing information", value: "missing_information" },
            { label: "Incorrect information", value: "incorrect_information" },
            { label: "Unclear flow or instruction", value: "unclear_flow" },
            {
              label: "Outdated information or screenshot",
              value: "outdated_information",
            },
            {
              label: "Add new text / Autologger request",
              value: "add_new_text",
            },
            { label: "New or rising issue / trend", value: "new_rising_issue" },
            { label: "Technical / System issue", value: "technical_system" },
          ],
        },
        {
          id: "description",
          type: "textarea",
          label: "What is wrong and what should it say instead?",
          placeholder:
            "Describe the problem and, if you know it, what the correct information should be. Stick to facts.",
          required: true,
          colSpan: 12,
          validation: { minLength: 20 },
        },
      ],
    },
    {
      id: "sec-impact",
      title: "Impact",
      fields: [
        {
          id: "trigger",
          type: "select",
          label: "How did you find this?",
          placeholder: "Select trigger",
          required: true,
          colSpan: 12,
          options: [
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
          ],
        },
        {
          id: "impact",
          type: "select",
          label: "What happens if an agent follows the guide as it is today?",
          placeholder: "Select impact",
          helpText:
            "Pick based on what is happening now, not how important you think the topic is.",
          required: true,
          colSpan: 12,
          options: [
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
          ],
        },
      ],
    },
    {
      id: "sec-evidence",
      title: "Evidence",
      description:
        "Use a screenshot to show the exact location in the article.",
      fields: [],
    },
  ],
};

const DEPT_FIELDS: Record<string, FormField> = {
  cc: {
    id: "language_issue",
    type: "select",
    label: "Language / Translation Issue?",
    placeholder: "Select if applicable",
    required: false,
    colSpan: 6,
    helpText:
      "CC guides are multilingual — flag if the issue is language-specific",
    options: [
      { label: "Not a language issue", value: "none" },
      { label: "Missing translation (Spanish)", value: "missing_es" },
      { label: "Missing translation (other)", value: "missing_other" },
      { label: "Wrong translation", value: "wrong_translation" },
      { label: "Tone / terminology not aligned", value: "tone_mismatch" },
    ],
  },
  kyc: {
    id: "compliance_impact",
    type: "select",
    label: "Compliance / Regulatory Impact?",
    placeholder: "Select if applicable",
    required: false,
    colSpan: 6,
    helpText:
      "Flag if the issue could affect regulatory or compliance decisions",
    options: [
      { label: "No compliance impact", value: "none" },
      { label: "Wrong policy or regulatory rule", value: "wrong_policy" },
      { label: "Incorrect document requirements", value: "wrong_docs" },
      { label: "Wrong queue or team routing", value: "wrong_routing" },
      { label: "Outdated compliance procedure", value: "outdated_compliance" },
    ],
  },
  payments: {
    id: "payments_area",
    type: "select",
    label: "Payments Area",
    placeholder: "Select area",
    required: false,
    colSpan: 6,
    helpText: "Helps route the feedback to the right reviewer",
    options: [
      { label: "Not specific", value: "none" },
      { label: "Transfers / Payouts", value: "transfers" },
      { label: "Receiving accounts / Banking", value: "receiving" },
      { label: "Fees / Pricing", value: "fees" },
      { label: "Disputes / Chargebacks", value: "disputes" },
    ],
  },
};

type Dept = "generic" | "cc" | "kyc" | "payments";
const DEPT_OPTIONS: { label: string; value: Dept; color: string }[] = [
  { label: "Generic", value: "generic", color: "#7a7468" },
  { label: "CC", value: "cc", color: "#4a72c4" },
  { label: "KYC", value: "kyc", color: "#2a7a4f" },
  { label: "Payments", value: "payments", color: "#8b5a2b" },
];

const selectedDept = ref<Dept>("generic");

function buildSchema(dept: Dept): FormSchema {
  const schema = JSON.parse(JSON.stringify(BASE_SCHEMA)) as FormSchema;
  if (dept !== "generic" && DEPT_FIELDS[dept]) {
    const sec = schema.sections.find((s) => s.id === "sec-issue");
    if (sec) sec.fields.push(JSON.parse(JSON.stringify(DEPT_FIELDS[dept])));
  }
  return schema;
}

const builderSchema = useStorage<FormSchema>(
  "dfb-schema-v3",
  buildSchema("generic"),
);
const previewSchema = ref<FormSchema>(buildSchema("generic"));

function onDeptChange(dept: Dept) {
  selectedDept.value = dept;
  previewSchema.value = buildSchema(dept);
}

function applyPreview(schema: FormSchema) {
  previewSchema.value = JSON.parse(JSON.stringify(schema));
}

function printPreview() {
  const el = document.querySelector(".preview-panel") as HTMLElement;
  if (!el) return;
  const win = window.open("", "_blank", "width=800,height=900");
  if (!win) return;
  const styles = Array.from(document.styleSheets)
    .map((s) => {
      try {
        return Array.from(s.cssRules)
          .map((r) => r.cssText)
          .join("\n");
      } catch {
        return s.href ? `@import url("${s.href}");` : "";
      }
    })
    .join("\n");
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>${previewSchema.value.title}</title><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet"/><style>${styles}*,*::before,*::after{box-sizing:border-box}html,body{margin:0;padding:0;background:#f7f6f3;font-family:'DM Sans',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}.preview-panel{width:100%!important;height:auto!important;overflow:visible!important;background:#f7f6f3!important;padding:2rem!important}.preview-root{display:flex;justify-content:center;padding:0!important}.preview-card{max-width:520px!important;width:100%!important;box-shadow:none!important;border:1px solid #ece9e2!important}@media print{.preview-footer{display:none!important}}.print-meta{text-align:center;font-size:11px;color:#999891;margin-top:1.5rem}</style></head><body>${el.outerHTML}<p class="print-meta">KMS Lighthouse Feedback Form · ${new Date().toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}</p><script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script></body></html>`,
  );
  win.document.close();
}
</script>

<template>
  <div class="dfb-root">
    <div class="demo-banner">
      <span class="demo-label"
        ><i
          class="pi pi-eye"
          style="font-size: 0.72rem; margin-right: 4px"
        />Builder Preview Mode</span
      >
      <span class="demo-hint"
        >Select a team to see how the form adapts. In production this is
        automatic.</span
      >
      <div class="dept-tabs">
        <button
          v-for="opt in DEPT_OPTIONS"
          :key="opt.value"
          :class="['dept-tab', { active: selectedDept === opt.value }]"
          :style="
            selectedDept === opt.value
              ? { background: opt.color, borderColor: opt.color }
              : {}
          "
          @click="onDeptChange(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <Splitter
      class="dfb-splitter"
      :pt="{
        root: {
          style: 'height: calc(100vh - 44px); border: none; border-radius: 0;',
        },
      }"
    >
      <SplitterPanel :size="45" :minSize="30" class="preview-panel">
        <FormPreview :schema="previewSchema" />
      </SplitterPanel>
      <SplitterPanel :size="55" :minSize="35" class="builder-panel">
        <FormBuilder
          v-model="builderSchema"
          @apply-preview="applyPreview"
          @print-preview="printPreview"
        />
      </SplitterPanel>
    </Splitter>

    <FeedbackWidget />
  </div>
</template>

<style scoped>
.dfb-root {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  font-family: "DM Sans", "Inter", system-ui, sans-serif;
  display: flex;
  flex-direction: column;
}
.demo-banner {
  height: 44px;
  background: #2c2a25;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0 1.25rem;
  flex-shrink: 0;
}
.demo-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #8b7355;
  white-space: nowrap;
}
.demo-hint {
  font-size: 0.72rem;
  color: #7a7468;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dept-tabs {
  display: flex;
  gap: 0.35rem;
  flex-shrink: 0;
}
.dept-tab {
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 4px;
  border: 1px solid #4a4740;
  background: transparent;
  color: #999891;
  cursor: pointer;
  transition: all 0.15s;
}
.dept-tab:hover {
  border-color: #7a7468;
  color: #e8e6e1;
}
.dept-tab.active {
  color: #fff;
}
.preview-panel {
  background: #f7f6f3;
  overflow-y: auto;
}
.builder-panel {
  background: #ffffff;
  overflow-y: auto;
  border-left: 1px solid #e8e6e1;
}
</style>
