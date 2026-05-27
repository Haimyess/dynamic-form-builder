<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import draggable from 'vuedraggable'
import type { FormSection, FormField } from '../../types/schema'
import FieldCard from './FieldCard.vue'
import FieldDialog from './FieldDialog.vue'

const props = defineProps<{
  section: FormSection
  allFields: FormField[]
}>()

const emit = defineEmits<{
  'editSection': [section: FormSection]
  'deleteSection': [id: string]
  'updateSection': [section: FormSection]
}>()

const collapsed = ref(false)
const showFieldDialog = ref(false)
const editingField = ref<FormField | null>(null)

// Delete confirm dialog state
const showDeleteSectionDialog = ref(false)

function addField() {
  editingField.value = null
  showFieldDialog.value = true
}

function editField(field: FormField) {
  editingField.value = JSON.parse(JSON.stringify(field))
  showFieldDialog.value = true
}

function saveField(field: FormField) {
  const updated = { ...props.section, fields: [...props.section.fields] }
  const idx = updated.fields.findIndex((f) => f.id === field.id)
  if (idx >= 0) updated.fields[idx] = field
  else updated.fields.push(field)
  emit('updateSection', updated)
  showFieldDialog.value = false
}

function deleteField(fieldId: string) {
  emit('updateSection', {
    ...props.section,
    fields: props.section.fields.filter((f) => f.id !== fieldId),
  })
}

function onFieldsReorder(newFields: FormField[]) {
  emit('updateSection', { ...props.section, fields: newFields })
}
</script>

<template>
  <div class="section-card">
    <!-- Section header -->
    <div class="section-card-header">
      <div class="section-card-left">
        <button class="drag-handle" title="Drag to reorder"><i class="pi pi-bars" /></button>
        <button class="collapse-btn" @click="collapsed = !collapsed">
          <i :class="collapsed ? 'pi pi-chevron-right' : 'pi pi-chevron-down'" />
        </button>
        <div class="section-card-info">
          <span class="section-card-name">{{ section.title || 'Untitled Section' }}</span>
          <span class="section-card-count">{{ section.fields.length }} field{{ section.fields.length !== 1 ? 's' : '' }}</span>
        </div>
      </div>
      <div class="section-card-actions">
        <Button icon="pi pi-pencil" text rounded size="small" class="icon-btn" title="Edit section"
          @click="emit('editSection', section)" />
        <Button icon="pi pi-trash" text rounded size="small" class="icon-btn danger" title="Delete section"
          @click="showDeleteSectionDialog = true" />
      </div>
    </div>

    <!-- Fields list -->
    <div v-if="!collapsed" class="section-card-body">
      <draggable :list="section.fields" item-key="id" handle=".field-drag-handle"
        ghost-class="drag-ghost" tag="div" class="fields-list"
        @end="onFieldsReorder(section.fields)">
        <template #item="{ element: field }">
          <FieldCard :field="field" @edit="editField" @delete="deleteField" />
        </template>
      </draggable>

      <div v-if="section.fields.length === 0" class="no-fields">No fields yet.</div>

      <button class="add-field-btn" @click="addField">
        <i class="pi pi-plus" /> Add Field
      </button>
    </div>

    <!-- Field dialog -->
    <FieldDialog
      v-if="showFieldDialog"
      :field="editingField"
      :all-fields="allFields"
      @save="saveField"
      @close="showFieldDialog = false"
    />

    <!-- Delete section confirm dialog -->
    <Dialog
      v-model:visible="showDeleteSectionDialog"
      header="Delete Section"
      modal
      :closable="true"
      :style="{ width: '400px' }"
    >
      <div class="confirm-body">
        <div class="confirm-icon">
          <i class="pi pi-exclamation-triangle" />
        </div>
        <div class="confirm-text">
          <p>Are you sure you want to delete <strong>{{ section.title || 'this section' }}</strong>?</p>
          <p class="confirm-sub">All {{ section.fields.length }} field{{ section.fields.length !== 1 ? 's' : '' }} inside will be permanently removed.</p>
        </div>
      </div>
      <template #footer>
        <Button label="Cancel" text @click="showDeleteSectionDialog = false" />
        <Button
          label="Delete"
          icon="pi pi-trash"
          class="delete-confirm-btn"
          @click="() => { showDeleteSectionDialog = false; emit('deleteSection', section.id) }"
        />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.section-card { border: 1px solid #ece9e2; border-radius: 8px; overflow: hidden; background: #fff; }

.section-card-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0.6rem 0.75rem; background: #faf9f7;
  border-bottom: 1px solid #ece9e2; gap: 0.5rem;
}
.section-card-left { display: flex; align-items: center; gap: 0.4rem; min-width: 0; flex: 1; }

.drag-handle {
  cursor: grab; background: none; border: none; padding: 3px 4px;
  color: #ccc6ba; border-radius: 4px; display: flex; align-items: center;
  font-size: 0.75rem; flex-shrink: 0;
}
.drag-handle:active { cursor: grabbing; }
.drag-handle:hover { color: #8b7355; background: #f2ede4; }

.collapse-btn {
  background: none; border: none; padding: 3px 4px; color: #999891;
  cursor: pointer; border-radius: 4px; font-size: 0.7rem;
  display: flex; align-items: center; flex-shrink: 0;
}
.collapse-btn:hover { background: #f2ede4; color: #3d3b35; }

.section-card-info { display: flex; flex-direction: column; min-width: 0; }
.section-card-name { font-size: 0.85rem; font-weight: 600; color: #2c2a25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.section-card-count { font-size: 0.7rem; color: #999891; }

.section-card-actions { display: flex; align-items: center; gap: 0.1rem; flex-shrink: 0; }
:deep(.icon-btn.p-button) { color: #999891; padding: 0.25rem !important; width: 28px; height: 28px; }
:deep(.icon-btn.p-button:hover) { color: #3d3b35 !important; background: #f2ede4 !important; }
:deep(.icon-btn.danger.p-button:hover) { color: #b05a3a !important; background: #fdf1ec !important; }

.section-card-body { padding: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
.fields-list { display: flex; flex-direction: column; gap: 0.4rem; }
.drag-ghost { opacity: 0.35; background: #f7f6f3; border-radius: 6px; }
.no-fields { font-size: 0.78rem; color: #ccc6ba; text-align: center; padding: 0.75rem; }

.add-field-btn {
  display: flex; align-items: center; justify-content: center; gap: 0.4rem;
  width: 100%; padding: 0.45rem; font-size: 0.78rem; font-weight: 500;
  color: #7a7468; background: transparent; border: 1px dashed #ddd9d1;
  border-radius: 6px; cursor: pointer; transition: all 0.15s;
}
.add-field-btn:hover { border-color: #8b7355; color: #8b7355; background: #faf9f7; }
.add-field-btn i { font-size: 0.7rem; }

/* Confirm dialog */
.confirm-body { display: flex; align-items: flex-start; gap: 1rem; padding: 0.5rem 0; }
.confirm-icon { font-size: 1.5rem; color: #b05a3a; flex-shrink: 0; padding-top: 2px; }
.confirm-text p { margin: 0 0 0.3rem; font-size: 0.88rem; color: #2c2a25; }
.confirm-sub { font-size: 0.78rem !important; color: #7a7468 !important; }

:deep(.delete-confirm-btn.p-button) {
  background: #b05a3a !important; border-color: #b05a3a !important;
}
:deep(.delete-confirm-btn.p-button:hover) {
  background: #923f24 !important; border-color: #923f24 !important;
}
</style>
