<script setup lang="ts">
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Checkbox from 'primevue/checkbox'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import type { FormSection, FormField } from '../../types/schema'
import { nanoid } from '../../utils/nanoid'
import ConditionalLogicEditor from './ConditionalLogicEditor.vue'

const props = defineProps<{
  section: FormSection | null
  allFields: FormField[]
}>()

const emit = defineEmits<{
  'save': [section: FormSection]
  'close': []
}>()

const form = ref<FormSection>(makeEmpty())

function makeEmpty(): FormSection {
  return {
    id: `sec-${nanoid()}`,
    title: '',
    description: '',
    collapsible: false,
    fields: [],
  }
}

watch(
  () => props.section,
  (val) => {
    form.value = val ? JSON.parse(JSON.stringify(val)) : makeEmpty()
  },
  { immediate: true }
)

function save() {
  if (!form.value.title.trim()) {
    alert('Section title is required.')
    return
  }
  emit('save', { ...form.value })
}

const isEdit = () => !!props.section
</script>

<template>
  <Dialog
    :visible="true"
    :header="isEdit() ? 'Edit Section' : 'Add Section'"
    modal
    :closable="true"
    :style="{ width: '520px' }"
    @update:visible="(v) => !v && emit('close')"
  >
    <div class="section-dialog-body">
      <div class="form-field">
        <label>Title <span class="req">*</span></label>
        <InputText v-model="form.title" placeholder="Section title" class="w-full" />
      </div>

      <div class="form-field">
        <label>Description</label>
        <Textarea v-model="form.description" placeholder="Optional description" rows="2" class="w-full" autoResize />
      </div>

      <div class="form-field checkbox-row">
        <Checkbox v-model="form.collapsible" :binary="true" inputId="collapsible" />
        <label for="collapsible" class="checkbox-label">Collapsible section</label>
      </div>

      <Divider />

      <div class="form-field">
        <label class="logic-label">Visible If <span class="optional">(optional)</span></label>
        <p class="logic-hint">Show this section only when conditions are met.</p>
        <ConditionalLogicEditor
          v-model="form.visibleIf"
          :available-fields="allFields"
        />
      </div>
    </div>

    <template #footer>
      <Button label="Cancel" text @click="emit('close')" />
      <Button :label="isEdit() ? 'Save Changes' : 'Add Section'" @click="save" />
    </template>
  </Dialog>
</template>

<style scoped>
.section-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0.25rem 0;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.form-field label {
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
  font-size: 0.75rem;
}

.checkbox-row {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}
.checkbox-label {
  font-size: 0.82rem;
  color: #3d3b35;
  cursor: pointer;
}

.logic-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: #2c2a25;
}
.logic-hint {
  font-size: 0.75rem;
  color: #7a7468;
  margin: 0;
}

:deep(.w-full) {
  width: 100%;
}
</style>
