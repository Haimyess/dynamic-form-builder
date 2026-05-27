<script setup lang="ts">
import { ref } from "vue";
import { useStorage } from "@vueuse/core";
import Splitter from "primevue/splitter";
import SplitterPanel from "primevue/splitterpanel";
import FormPreview from "./FormPreview.vue";
import FormBuilder from "./FormBuilder.vue";
import type { FormSchema } from "../types/schema";
import FeedbackWidget from "./FeedbackWidget.vue";

const DEFAULT_SCHEMA: FormSchema = {
  title: "IT Asset Request Form",
  logo: "",
  sections: [
    {
      id: "sec-1",
      title: "Personal Information",
      fields: [
        {
          id: "f-1",
          type: "text",
          label: "First Name",
          placeholder: "First Name",
          required: true,
          colSpan: 6,
        },
        {
          id: "f-2",
          type: "text",
          label: "Last Name",
          placeholder: "Last Name",
          required: true,
          colSpan: 6,
        },
        {
          id: "f-3",
          type: "email",
          label: "Email Address",
          placeholder: "you@company.com",
          required: true,
          colSpan: 12,
        },
      ],
    },
    {
      id: "sec-2",
      title: "Asset Details",
      fields: [
        {
          id: "f-4",
          type: "select",
          label: "Asset Needed",
          placeholder: "Choose One",
          required: true,
          colSpan: 12,
          options: [
            { label: "Laptop", value: "laptop" },
            { label: "Monitor", value: "monitor" },
            { label: "Keyboard", value: "keyboard" },
            { label: "Mouse", value: "mouse" },
            { label: "Headset", value: "headset" },
          ],
        },
        {
          id: "f-5",
          type: "text",
          label: "Serial Number",
          placeholder: "e.g. SN-2024-001",
          required: true,
          colSpan: 12,
        },
        {
          id: "f-6",
          type: "date",
          label: "Date Purchased",
          required: true,
          colSpan: 12,
        },
      ],
    },
  ],
  submitLabel: "Continue to Payment",
};

const builderSchema = useStorage<FormSchema>(
  "dfb-schema",
  JSON.parse(JSON.stringify(DEFAULT_SCHEMA)),
);
const previewSchema = ref<FormSchema>(
  JSON.parse(JSON.stringify(DEFAULT_SCHEMA)),
);

function applyPreview(schema: FormSchema) {
  previewSchema.value = JSON.parse(JSON.stringify(schema));
}

function printPreview() {
  const previewEl = document.querySelector(".preview-panel") as HTMLElement;
  if (!previewEl) return;

  const printWindow = window.open("", "_blank", "width=800,height=900");
  if (!printWindow) return;

  // Collect all stylesheets from the parent page
  const styles = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules)
          .map((r) => r.cssText)
          .join("\n");
      } catch {
        // cross-origin sheet — link it instead
        return sheet.href ? `@import url("${sheet.href}");` : "";
      }
    })
    .join("\n");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>${previewSchema.value.title || "Form Preview"}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
      <style>
        ${styles}

        *, *::before, *::after { box-sizing: border-box; }

        html, body {
          margin: 0;
          padding: 0;
          background: #f7f6f3;
          font-family: 'DM Sans', 'Inter', system-ui, sans-serif;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        /* Strip the split-panel chrome, show only the card */
        .preview-panel {
          width: 100% !important;
          height: auto !important;
          overflow: visible !important;
          background: #f7f6f3 !important;
          padding: 2rem !important;
        }

        /* Ensure the card stays centred and sized */
        .preview-root {
          display: flex;
          justify-content: center;
          padding: 0 !important;
        }

        .preview-card {
          max-width: 520px !important;
          width: 100% !important;
          box-shadow: none !important;
          border: 1px solid #ece9e2 !important;
        }

        /* Hide the submit button on print */
        @media print {
          .preview-footer { display: none !important; }
        }

        /* Print watermark */
        .print-meta {
          text-align: center;
          font-size: 11px;
          color: #999891;
          margin-top: 1.5rem;
          font-family: 'DM Sans', sans-serif;
        }
      </style>
    </head>
    <body>
      ${previewEl.outerHTML}
      <p class="print-meta">
        Form Builder Preview &nbsp;·&nbsp; ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
      </p>
      <script>
        window.onload = function() {
          setTimeout(function() { window.print() }, 400)
        }
      <\/script>
    </body>
    </html>
  `);
  printWindow.document.close();
}
</script>

<template>
  <div class="dfb-root">
    <Splitter
      class="dfb-splitter"
      :pt="{
        root: { style: 'height: 100vh; border: none; border-radius: 0;' },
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
