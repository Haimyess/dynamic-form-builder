<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import Checkbox from 'primevue/checkbox'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import type { FormField, FieldType } from '../../types/schema'
import { nanoid } from '../../utils/nanoid'
import ConditionalLogicEditor from './ConditionalLogicEditor.vue'
import OptionsEditor from './OptionsEditor.vue'
import DynamicOptionsEditor from './DynamicOptionsEditor.vue'

const props = defineProps<{
  field: FormField | null
  allFields: FormField[]
}>()

const emit = defineEmits<{
  'save': [field: FormField]
  'close': []
}>()

const FIELD_TYPES: { label: string; value: FieldType }[] = [
  { label: 'Text', value: 'text' },
  { label: 'Email', value: 'email' },
  { label: 'Phone', value: 'tel' },
  { label: 'Number', value: 'number' },
  { label: 'Date', value: 'date' },
  { label: 'Textarea', value: 'textarea' },
  { label: 'Select (Dropdown)', value: 'select' },
  { label: 'Multi-Select', value: 'multiselect' },
  { label: 'Checkbox Group', value: 'checkbox' },
  { label: 'Radio Group', value: 'radio' },
  { label: 'File Upload', value: 'file' },
  { label: 'Hidden', value: 'hidden' },
]

const COL_SPAN_OPTIONS = [
  { label: '1/12', value: 1 },
  { label: '2/12', value: 2 },
  { label: '3/12 (¼)', value: 3 },
  { label: '4/12 (⅓)', value: 4 },
  { label: '5/12', value: 5 },
  { label: '6/12 (½)', value: 6 },
  { label: '7/12', value: 7 },
  { label: '8/12 (⅔)', value: 8 },
  { label: '9/12 (¾)', value: 9 },
  { label: '10/12', value: 10 },
  { label: '11/12', value: 11 },
  { label: '12/12 (Full)', value: 12 },
]

// Always initialise validation so the template never reads undefined.minLength
function makeEmpty(): FormField {
  return {
    id: `f-${nanoid()}`,
    type: 'text',
    label: '',
    placeholder: '',
    helpText: '',
    required: false,
    disabled: false,
    colSpan: 12,
    options: [],
    validation: {
      minLength: undefined,
      maxLength: undefined,
      min: undefined,
      max: undefined,
      pattern: '',
      patternMessage: '',
    },
  }
}

const form = ref<FormField>(makeEmpty())
const activeTab = ref('general')

watch(
  () => props.field,
  (val) => {
    if (val) {
      const copy = JSON.parse(JSON.stringify(val))
      // Ensure validation object always exists
      if (!copy.validation) {
        copy.validation = {
          minLength: undefined,
          maxLength: undefined,
          min: undefined,
          max: undefined,
          pattern: '',
          patternMessage: '',
        }
      }
      form.value = copy
    } else {
      form.value = makeEmpty()
    }
    activeTab.value = 'general'
  },
  { immediate: true }
)

const hasOptions = computed(() =>
  ['select', 'multiselect', 'checkbox', 'radio'].includes(form.value.type)
)

// Select fields that could be a "parent" for dynamic options (other selects/radios)
const selectableParentFields = computed(() =>
  props.allFields.filter(
    (f) => f.id !== form.value.id && ['select', 'radio'].includes(f.type)
  )
)

const isEdit = () => !!props.field

function save() {
  if (!form.value.label.trim()) {
    alert('Field label is required.')
    return
  }
  // Clean empty validation object before saving
  const toSave = { ...form.value }
  const v = toSave.validation
  if (v && !v.minLength && !v.maxLength && !v.min && !v.max && !v.pattern) {
    delete toSave.validation
  }
  emit('save', toSave)
}
</script>

<template>
  <Dialog
    :visible="true"
    :header="isEdit() ? `Edit Field: ${field?.label ?? ''}` : 'Add Field'"
    modal
    :closable="true"
    :style="{ width: '600px', maxHeight: '90vh' }"
    :contentStyle="{ overflow: 'auto', padding: '0 1.25rem 1.25rem' }"
    @update:visible="(v) => !v && emit('close')"
  >
    <Tabs v-model:value="activeTab" class="field-dialog-tabs">
      <TabList>
        <Tab value="general">General</Tab>
        <Tab value="options" v-if="hasOptions">Options</Tab>
        <Tab value="dynamic" v-if="hasOptions && selectableParentFields.length > 0">Dynamic</Tab>
        <Tab value="validation">Validation</Tab>
        <Tab value="logic">Logic</Tab>
      </TabList>

      <TabPanels>
        <!-- ── GENERAL ── -->
        <TabPanel value="general">
          <div class="tab-body">
            <div class="form-row-2">
              <div class="form-field">
                <label>Field Type <span class="req">*</span></label>
                <Select v-model="form.type" :options="FIELD_TYPES" optionLabel="label" optionValue="value" class="w-full" />
              </div>
              <div class="form-field">
                <label>Column Span</label>
                <Select v-model="form.colSpan" :options="COL_SPAN_OPTIONS" optionLabel="label" optionValue="value" class="w-full" />
              </div>
            </div>

            <div class="form-field">
              <label>Label <span class="req">*</span></label>
              <InputText v-model="form.label" placeholder="Field label shown to user" class="w-full" />
            </div>

            <div class="form-field">
              <label>Field ID</label>
              <InputText v-model="form.id" placeholder="e.g. first_name" class="w-full" />
              <span class="field-hint">Used in logic conditions and form values</span>
            </div>

            <div class="form-field">
              <label>Placeholder</label>
              <InputText v-model="form.placeholder" placeholder="Placeholder text" class="w-full" />
            </div>

            <div class="form-field">
              <label>Help Text</label>
              <InputText v-model="form.helpText" placeholder="Brief instruction below the field" class="w-full" />
            </div>

            <div class="form-field">
              <label>Default Value</label>
              <InputText v-model="(form as any).defaultValue" placeholder="Default value" class="w-full" />
            </div>

            <div class="checkboxes-row">
              <div class="checkbox-item">
                <Checkbox v-model="form.required" :binary="true" inputId="fd-required" />
                <label for="fd-required">Required</label>
              </div>
              <div class="checkbox-item">
                <Checkbox v-model="form.disabled" :binary="true" inputId="fd-disabled" />
                <label for="fd-disabled">Disabled</label>
              </div>
            </div>
          </div>
        </TabPanel>

        <!-- ── OPTIONS ── -->
        <TabPanel value="options" v-if="hasOptions">
          <div class="tab-body">
            <p class="section-hint">Define the base choices for this field.</p>
            <OptionsEditor v-model="form.options" />
          </div>
        </TabPanel>

        <!-- ── DYNAMIC OPTIONS ── -->
        <TabPanel value="dynamic" v-if="hasOptions && selectableParentFields.length > 0">
          <div class="tab-body">
            <p class="section-hint">
              Show different options depending on the value of another dropdown.
              The base options (defined in the Options tab) are shown when no match is found.
            </p>
            <DynamicOptionsEditor
              v-model="form.dynamicOptions"
              :parent-fields="selectableParentFields"
              :all-fields="allFields"
            />
          </div>
        </TabPanel>

        <!-- ── VALIDATION ── -->
        <TabPanel value="validation">
          <div class="tab-body">
            <p class="section-hint">Optional constraints on the field value.</p>
            <div class="form-row-2">
              <div class="form-field">
                <label>Min Length</label>
                <InputNumber v-model="form.validation!.minLength" :min="0" class="w-full" placeholder="—" />
              </div>
              <div class="form-field">
                <label>Max Length</label>
                <InputNumber v-model="form.validation!.maxLength" :min="0" class="w-full" placeholder="—" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-field">
                <label>Min Value</label>
                <InputNumber v-model="form.validation!.min" class="w-full" placeholder="—" />
              </div>
              <div class="form-field">
                <label>Max Value</label>
                <InputNumber v-model="form.validation!.max" class="w-full" placeholder="—" />
              </div>
            </div>
            <div class="form-field">
              <label>Regex Pattern</label>
              <InputText v-model="form.validation!.pattern" placeholder="e.g. ^[a-z]+$" class="w-full" />
            </div>
            <div class="form-field">
              <label>Pattern Error Message</label>
              <InputText v-model="form.validation!.patternMessage" placeholder="e.g. Only lowercase letters allowed" class="w-full" />
            </div>
          </div>
        </TabPanel>

        <!-- ── LOGIC ── -->
        <TabPanel value="logic">
          <div class="tab-body">
            <div class="logic-section">
              <h4 class="logic-section-title">Visible If</h4>
              <p class="section-hint">Show this field only when conditions are met.</p>
              <ConditionalLogicEditor
                v-model="form.visibleIf"
                :available-fields="allFields.filter((f) => f.id !== form.id)"
              />
            </div>

            <Divider />

            <div class="logic-section">
              <h4 class="logic-section-title">Required If</h4>
              <p class="section-hint">Make this field required when conditions are met.</p>
              <ConditionalLogicEditor
                v-model="form.requiredIf"
                :available-fields="allFields.filter((f) => f.id !== form.id)"
              />
            </div>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>

    <template #footer>
      <Button label="Cancel" text @click="emit('close')" />
      <Button :label="isEdit() ? 'Save Changes' : 'Add Field'" @click="save" />
    </template>
  </Dialog>
</template>

<style scoped>
.field-dialog-tabs { margin: 0 -1.25rem; }
:deep(.p-tablist) { padding: 0 1.25rem; border-bottom: 1px solid #ece9e2; }
:deep(.p-tab) { font-size: 0.8rem; }
:deep(.p-tabpanel) { padding: 0; }

.tab-body { padding: 1rem 0 0.5rem; display: flex; flex-direction: column; gap: 0.85rem; }
.form-field { display: flex; flex-direction: column; gap: 0.3rem; }
.form-field label { font-size: 0.78rem; font-weight: 500; color: #3d3b35; }
.req { color: #b05a3a; margin-left: 2px; }
.field-hint { font-size: 0.7rem; color: #999891; }
.form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
.section-hint { font-size: 0.78rem; color: #7a7468; margin: 0; }
.checkboxes-row { display: flex; gap: 1.5rem; flex-wrap: wrap; }
.checkbox-item { display: flex; align-items: center; gap: 0.4rem; }
.checkbox-item label { font-size: 0.82rem; color: #3d3b35; cursor: pointer; }
.logic-section { display: flex; flex-direction: column; gap: 0.4rem; }
.logic-section-title { font-size: 0.82rem; font-weight: 600; color: #2c2a25; margin: 0; }
:deep(.w-full) { width: 100%; }
</style>
