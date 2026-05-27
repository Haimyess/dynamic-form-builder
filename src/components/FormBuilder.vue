<script setup lang="ts">
import { ref, watch } from "vue";
import Button from "primevue/button";
import Tabs from "primevue/tabs";
import Tab from "primevue/tab";
import TabList from "primevue/tablist";
import TabPanels from "primevue/tabpanels";
import TabPanel from "primevue/tabpanel";
import Textarea from "primevue/textarea";
import Message from "primevue/message";
import InputText from "primevue/inputtext";
import yaml from "js-yaml";
import draggable from "vuedraggable";
import type { FormSchema, FormSection } from "../types/schema";
import SectionEditor from "./builder/SectionEditor.vue";
import SectionDialog from "./builder/SectionDialog.vue";
import { useYamlImport } from "../composables/useYamlImport";

const props = defineProps<{ modelValue: FormSchema }>();
const emit = defineEmits<{
  "update:modelValue": [schema: FormSchema];
  applyPreview: [schema: FormSchema];
  printPreview: [];
}>();

// ── Local mutable copy (NOT a computed — avoids read-only mutation bugs) ──
// Use a factory so HMR re-mounts always get a valid initial value
function cloneSchema(s: FormSchema | undefined | null): FormSchema {
  if (!s) return { title: "", sections: [], submitLabel: "Submit" };
  return JSON.parse(JSON.stringify(s));
}

const localSchema = ref<FormSchema>(cloneSchema(props.modelValue));

// Keep in sync when parent pushes a full replacement (YAML import, JSON apply from outside)
watch(
  () => props.modelValue,
  (val) => {
    localSchema.value = cloneSchema(val);
  },
  { immediate: true }, // also covers HMR: re-run on every hot reload
);

function pushUpdate() {
  emit("update:modelValue", JSON.parse(JSON.stringify(localSchema.value)));
}

// ── JSON editor tab ──────────────────────────────────────────
const jsonText = ref("");
const jsonError = ref("");
const jsonDirty = ref(false); // true while user is typing — suppress external sync

function onJsonTabOpen() {
  jsonText.value = JSON.stringify(localSchema.value, null, 2);
  jsonError.value = "";
  jsonDirty.value = false;
}

function applyJson() {
  try {
    const parsed = JSON.parse(jsonText.value);
    localSchema.value = parsed;
    pushUpdate();
    jsonError.value = "";
    jsonDirty.value = false;
  } catch (e: any) {
    jsonError.value = e.message;
  }
}

// ── YAML import ──────────────────────────────────────────────
const yamlText = ref("");
const yamlError = ref("");
const { convertYamlToSchema } = useYamlImport();

function importYaml() {
  try {
    const raw = yaml.load(yamlText.value) as any;
    const converted = convertYamlToSchema(raw);
    localSchema.value = converted;
    pushUpdate();
    yamlError.value = "";
    yamlText.value = "";
  } catch (e: any) {
    yamlError.value = e.message;
  }
}

// ── Visual Builder ───────────────────────────────────────────
const showSectionDialog = ref(false);
const editingSection = ref<FormSection | null>(null);

function addSection() {
  editingSection.value = null;
  showSectionDialog.value = true;
}

function editSection(section: FormSection) {
  editingSection.value = JSON.parse(JSON.stringify(section));
  showSectionDialog.value = true;
}

function saveSection(section: FormSection) {
  const idx = localSchema.value.sections.findIndex((s) => s.id === section.id);
  if (idx >= 0) localSchema.value.sections[idx] = section;
  else localSchema.value.sections.push(section);
  pushUpdate();
  showSectionDialog.value = false;
}

function deleteSection(sectionId: string) {
  localSchema.value.sections = localSchema.value.sections.filter(
    (s) => s.id !== sectionId,
  );
  pushUpdate();
}

function onSectionsReorder() {
  pushUpdate();
}

function updateSection(section: FormSection) {
  const idx = localSchema.value.sections.findIndex((s) => s.id === section.id);
  if (idx >= 0) {
    localSchema.value.sections[idx] = section;
    pushUpdate();
  }
}

// ── Apply to Preview ─────────────────────────────────────────
function applyPreview() {
  emit("applyPreview", JSON.parse(JSON.stringify(localSchema.value)));
}

// ── Export JSON ───────────────────────────────────────────────
function downloadSchema() {
  const blob = new Blob([JSON.stringify(localSchema.value, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${localSchema.value.title.toLowerCase().replace(/\s+/g, "-") || "form-schema"}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Print Preview ─────────────────────────────────────────────
function printPreview() {
  emit("printPreview");
}

// ── Active tab ────────────────────────────────────────────────
const activeTab = ref("visual");

function onTabChange(val: string | number) {
  if (val === "json") onJsonTabOpen();
}
</script>

<template>
  <div class="builder-root">
    <!-- Header -->
    <div class="builder-header">
      <div class="builder-header-left">
        <span class="builder-badge">Builder</span>
        <InputText
          v-model="localSchema.title"
          class="form-title-input"
          placeholder="Form title"
          @change="pushUpdate"
        />
      </div>
      <div class="header-actions">
        <Button
          icon="pi pi-download"
          v-tooltip.bottom="'Download JSON'"
          text
          rounded
          class="icon-action-btn"
          @click="downloadSchema"
        />
        <Button
          icon="pi pi-print"
          v-tooltip.bottom="'Print Preview'"
          text
          rounded
          class="icon-action-btn"
          @click="printPreview"
        />
        <Button
          label="Apply to Preview"
          icon="pi pi-arrow-left"
          iconPos="left"
          class="apply-btn"
          @click="applyPreview"
        />
      </div>
    </div>

    <!-- Tabs -->
    <Tabs
      v-model:value="activeTab"
      class="builder-tabs"
      @update:value="onTabChange"
    >
      <TabList>
        <Tab value="visual"
          ><i
            class="pi pi-th-large"
            style="margin-right: 6px; font-size: 0.8rem"
          />Visual</Tab
        >
        <Tab value="json"
          ><i
            class="pi pi-code"
            style="margin-right: 6px; font-size: 0.8rem"
          />JSON</Tab
        >
        <Tab value="yaml"
          ><i
            class="pi pi-file"
            style="margin-right: 6px; font-size: 0.8rem"
          />YAML Import</Tab
        >
      </TabList>

      <TabPanels>
        <!-- ── VISUAL TAB ── -->
        <TabPanel value="visual">
          <div class="visual-tab">
            <draggable
              :list="localSchema.sections"
              item-key="id"
              handle=".drag-handle"
              ghost-class="drag-ghost"
              @end="onSectionsReorder"
              tag="div"
              class="sections-list"
            >
              <template #item="{ element: section }">
                <SectionEditor
                  :section="section"
                  :all-fields="localSchema.sections.flatMap((s) => s.fields)"
                  @edit-section="editSection"
                  @delete-section="deleteSection"
                  @update-section="updateSection"
                />
              </template>
            </draggable>

            <div v-if="localSchema.sections.length === 0" class="empty-state">
              <i class="pi pi-inbox" style="font-size: 2rem; color: #ccc6ba" />
              <p>No sections yet. Add one to get started.</p>
            </div>

            <Button
              label="Add Section"
              icon="pi pi-plus"
              class="add-section-btn"
              outlined
              @click="addSection"
            />
          </div>
        </TabPanel>

        <!-- ── JSON TAB ── -->
        <TabPanel value="json">
          <div class="json-tab">
            <p class="tab-hint">
              Paste or edit schema JSON, then press "Apply JSON".
            </p>
            <Message
              v-if="jsonError"
              severity="error"
              :closable="false"
              class="tab-message"
              >{{ jsonError }}</Message
            >
            <Textarea
              v-model="jsonText"
              rows="28"
              class="json-editor"
              spellcheck="false"
              autocomplete="off"
              @input="jsonDirty = true"
            />
            <div class="tab-actions">
              <Button
                label="Apply JSON"
                icon="pi pi-check"
                @click="applyJson"
              />
              <Button
                label="Format"
                icon="pi pi-align-left"
                outlined
                @click="
                  () => {
                    try {
                      jsonText = JSON.stringify(JSON.parse(jsonText), null, 2);
                    } catch {}
                  }
                "
              />
              <Button
                label="Reset"
                icon="pi pi-refresh"
                text
                @click="onJsonTabOpen"
              />
            </div>
          </div>
        </TabPanel>

        <!-- ── YAML IMPORT TAB ── -->
        <TabPanel value="yaml">
          <div class="yaml-tab">
            <p class="tab-hint">
              Paste a YAML DSL and it will be converted into the canonical
              schema.
            </p>
            <details class="yaml-example">
              <summary>View example YAML DSL</summary>
              <pre class="yaml-code">
title: Employee Onboarding Form
sections:
  - title: Personal Info
    fields:
      - id: first_name
        type: text
        label: First Name
        required: true
        colSpan: 6
      - id: email
        type: email
        label: Email Address
        required: true
submitLabel: Submit Application</pre
              >
            </details>
            <Message
              v-if="yamlError"
              severity="error"
              :closable="false"
              class="tab-message"
              >{{ yamlError }}</Message
            >
            <Textarea
              v-model="yamlText"
              rows="20"
              class="yaml-editor"
              placeholder="Paste YAML here..."
              spellcheck="false"
            />
            <div class="tab-actions">
              <Button
                label="Import YAML"
                icon="pi pi-upload"
                @click="importYaml"
                :disabled="!yamlText.trim()"
              />
            </div>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>

    <!-- Section dialog -->
    <SectionDialog
      v-if="showSectionDialog"
      :section="editingSection"
      :all-fields="localSchema.sections.flatMap((s) => s.fields)"
      @save="saveSection"
      @close="showSectionDialog = false"
    />
  </div>
</template>

<style scoped>
.builder-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 100vh;
}

.builder-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.25rem 0.75rem;
  border-bottom: 1px solid #ece9e2;
  gap: 0.75rem;
  flex-shrink: 0;
}
.builder-header-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  flex: 1;
}

.builder-badge {
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #8b7355;
  background: #f2ede4;
  padding: 3px 8px;
  border-radius: 4px;
  white-space: nowrap;
}

:deep(.form-title-input.p-inputtext) {
  font-size: 0.9rem;
  font-weight: 600;
  border: none;
  background: transparent;
  padding: 0.25rem 0.4rem;
  color: #2c2a25;
  box-shadow: none !important;
  min-width: 0;
  flex: 1;
}
:deep(.form-title-input.p-inputtext:focus) {
  background: #f7f6f3;
  border-radius: 5px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  flex-shrink: 0;
}

:deep(.icon-action-btn.p-button) {
  color: #7a7468;
  width: 32px;
  height: 32px;
}
:deep(.icon-action-btn.p-button:hover) {
  color: #2c2a25 !important;
  background: #f2ede4 !important;
}

:deep(.apply-btn.p-button) {
  background: #2c2a25 !important;
  border-color: #2c2a25 !important;
  font-size: 0.8rem;
  padding: 0.45rem 0.9rem;
  white-space: nowrap;
}
:deep(.apply-btn.p-button:hover) {
  background: #1a1917 !important;
  border-color: #1a1917 !important;
}

.builder-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
}
:deep(.p-tabs) {
  flex: 1;
  display: flex;
  flex-direction: column;
}
:deep(.p-tabpanels) {
  flex: 1;
  overflow-y: auto;
}
:deep(.p-tablist) {
  border-bottom: 1px solid #ece9e2;
  padding: 0 1.25rem;
}
:deep(.p-tab) {
  font-size: 0.82rem;
  font-weight: 500;
  color: #7a7468;
}
:deep(.p-tab.p-tab-active) {
  color: #2c2a25;
}
:deep(.p-tabpanel) {
  padding: 0;
}

.visual-tab {
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.sections-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.drag-ghost {
  opacity: 0.4;
  background: #f7f6f3;
  border-radius: 8px;
}

.empty-state {
  text-align: center;
  padding: 3rem 1rem;
  color: #999891;
}
.empty-state p {
  font-size: 0.85rem;
  margin: 0.75rem 0 0;
}

:deep(.add-section-btn.p-button) {
  width: 100%;
  border-color: #ddd9d1;
  color: #7a7468;
  font-size: 0.82rem;
  border-style: dashed;
}
:deep(.add-section-btn.p-button:hover) {
  border-color: #8b7355;
  color: #8b7355;
  background: #faf9f7 !important;
}

.json-tab,
.yaml-tab {
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.tab-hint {
  font-size: 0.8rem;
  color: #7a7468;
  margin: 0;
}
.tab-message {
  font-size: 0.8rem;
}

:deep(.json-editor.p-textarea),
:deep(.yaml-editor.p-textarea) {
  font-family: "JetBrains Mono", "Fira Code", "Menlo", monospace;
  font-size: 0.78rem;
  line-height: 1.6;
  width: 100%;
  background: #f7f6f3;
  border-color: #ddd9d1;
  border-radius: 6px;
  color: #2c2a25;
  resize: vertical;
}

.tab-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.yaml-example {
  font-size: 0.8rem;
  color: #7a7468;
  background: #f7f6f3;
  border-radius: 6px;
  padding: 0.5rem 0.75rem;
  border: 1px solid #ece9e2;
}
.yaml-example summary {
  cursor: pointer;
  font-weight: 500;
  color: #3d3b35;
  padding: 0.25rem 0;
}
.yaml-code {
  font-family: "JetBrains Mono", "Fira Code", monospace;
  font-size: 0.75rem;
  line-height: 1.6;
  margin: 0.5rem 0 0;
  white-space: pre;
  overflow-x: auto;
  color: #3d3b35;
}
</style>
