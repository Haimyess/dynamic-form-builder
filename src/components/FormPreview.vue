<script setup lang="ts">
import { ref } from "vue";
import InputText from "primevue/inputtext";
import Textarea from "primevue/textarea";
import Select from "primevue/select";
import DatePicker from "primevue/datepicker";
import Checkbox from "primevue/checkbox";
import RadioButton from "primevue/radiobutton";
import FileUpload from "primevue/fileupload";
import Button from "primevue/button";
import type {
  FormSchema,
  FormField,
  FormSection,
  ConditionalLogic,
} from "../types/schema";

const props = defineProps<{ schema: FormSchema }>();

const formValues = ref<Record<string, unknown>>({});

// Evaluate a single conditional logic block against current form values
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

function handleSubmit() {
  alert("Form submitted!\n\n" + JSON.stringify(formValues.value, null, 2));
}
</script>

<template>
  <div class="preview-root">
    <div class="preview-card">
      <!-- Header -->
      <div class="preview-header">
        <div v-if="schema.logo" class="preview-logo">
          <img :src="schema.logo" alt="logo" />
        </div>
        <div v-else class="preview-logo-placeholder">
          <!-- <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 4L4 10L16 16L28 10L16 4Z" fill="#8b7355" opacity="0.8"/>
            <path d="M4 10V22L16 28V16L4 10Z" fill="#8b7355" opacity="0.5"/>
            <path d="M28 10V22L16 28V16L28 10Z" fill="#8b7355" opacity="0.3"/>
          </svg> -->
        </div>
        <h1 class="preview-title">{{ schema.title }}</h1>
        <p v-if="schema.description" class="preview-description">
          {{ schema.description }}
        </p>
      </div>

      <!-- Sections -->
      <div class="preview-sections">
        <template v-for="section in schema.sections" :key="section.id">
          <div v-if="isSectionVisible(section)" class="preview-section">
            <div v-if="section.title" class="section-header">
              <h2 class="section-title">{{ section.title }}</h2>
              <p v-if="section.description" class="section-description">
                {{ section.description }}
              </p>
            </div>

            <div class="fields-grid">
              <template v-for="field in section.fields" :key="field.id">
                <div
                  v-if="isFieldVisible(field)"
                  class="field-wrapper"
                  :style="{ gridColumn: `span ${field.colSpan ?? 12}` }"
                >
                  <label class="field-label">
                    {{ field.label }}
                    <span v-if="isFieldRequired(field)" class="required-mark"
                      >*</span
                    >
                  </label>

                  <!-- Text / Email / Tel / Number -->
                  <InputText
                    v-if="
                      ['text', 'email', 'tel', 'number'].includes(field.type)
                    "
                    v-model="(formValues as any)[field.id]"
                    :type="field.type"
                    :placeholder="field.placeholder ?? ''"
                    :disabled="field.disabled"
                    class="field-input"
                  />

                  <!-- Textarea -->
                  <Textarea
                    v-else-if="field.type === 'textarea'"
                    v-model="(formValues as any)[field.id]"
                    :placeholder="field.placeholder ?? ''"
                    :disabled="field.disabled"
                    class="field-input"
                    rows="3"
                    autoResize
                  />

                  <!-- Select -->
                  <Select
                    v-else-if="field.type === 'select'"
                    v-model="(formValues as any)[field.id]"
                    :options="getFieldOptions(field)"
                    optionLabel="label"
                    optionValue="value"
                    :placeholder="field.placeholder ?? 'Choose One'"
                    :disabled="field.disabled"
                    class="field-input"
                  />

                  <!-- Date -->
                  <DatePicker
                    v-else-if="field.type === 'date'"
                    v-model="(formValues as any)[field.id]"
                    :placeholder="field.placeholder ?? 'MM / DD / YYYY'"
                    showIcon
                    iconDisplay="input"
                    :disabled="field.disabled"
                    class="field-input"
                  />

                  <!-- Checkbox group -->
                  <div
                    v-else-if="field.type === 'checkbox'"
                    class="checkbox-group"
                  >
                    <div
                      v-for="opt in getFieldOptions(field)"
                      :key="opt.value"
                      class="checkbox-item"
                    >
                      <Checkbox
                        v-model="(formValues as any)[field.id]"
                        :value="opt.value"
                        :inputId="`${field.id}-${opt.value}`"
                      />
                      <label
                        :for="`${field.id}-${opt.value}`"
                        class="checkbox-label"
                        >{{ opt.label }}</label
                      >
                    </div>
                  </div>

                  <!-- Radio group -->
                  <div v-else-if="field.type === 'radio'" class="radio-group">
                    <div
                      v-for="opt in getFieldOptions(field)"
                      :key="opt.value"
                      class="radio-item"
                    >
                      <RadioButton
                        v-model="(formValues as any)[field.id]"
                        :value="opt.value"
                        :inputId="`${field.id}-${opt.value}`"
                        :name="field.id"
                      />
                      <label
                        :for="`${field.id}-${opt.value}`"
                        class="radio-label"
                        >{{ opt.label }}</label
                      >
                    </div>
                  </div>

                  <!-- File -->
                  <FileUpload
                    v-else-if="field.type === 'file'"
                    mode="basic"
                    :auto="false"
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

      <!-- Submit -->
      <div class="preview-footer">
        <Button
          :label="schema.submitLabel ?? 'Submit'"
          @click="handleSubmit"
          class="submit-btn"
          fluid
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.preview-root {
  min-height: 100%;
  padding: 2.5rem 2rem;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.preview-card {
  background: #ffffff;
  border-radius: 12px;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.06),
    0 4px 16px rgba(0, 0, 0, 0.04);
  width: 100%;
  max-width: 480px;
  padding: 2rem 2rem 1.5rem;
  border: 1px solid #ece9e2;
}

.preview-header {
  text-align: center;
  margin-bottom: 1.75rem;
}

.preview-logo {
  display: flex;
  justify-content: center;
  margin-bottom: 0.5rem;
}
.preview-logo img {
  height: 40px;
  width: auto;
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
  letter-spacing: -0.01em;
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
  /* subtle: no borders between sections for minimal look */
}

.section-header {
  margin-bottom: 0.75rem;
}
.section-title {
  font-size: 0.78rem;
  font-weight: 600;
  color: #7a7468;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 0 0 0.2rem;
}
.section-description {
  font-size: 0.8rem;
  color: #999891;
  margin: 0;
}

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

.required-mark {
  color: #b05a3a;
  margin-left: 2px;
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
  color: #2c2a25;
}
:deep(.field-input.p-inputtext:focus) {
  border-color: #8b7355;
  box-shadow: 0 0 0 2px rgba(139, 115, 85, 0.12);
}
:deep(.field-input .p-select-label) {
  font-size: 0.85rem;
}

.checkbox-group,
.radio-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.checkbox-item,
.radio-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.checkbox-label,
.radio-label {
  font-size: 0.83rem;
  color: #3d3b35;
  cursor: pointer;
}

.field-help {
  font-size: 0.75rem;
  color: #999891;
  margin: 0;
}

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
  letter-spacing: 0.01em;
  transition: background 0.15s;
}
:deep(.submit-btn.p-button:hover) {
  background: #7a6348 !important;
  border-color: #7a6348 !important;
}
</style>
