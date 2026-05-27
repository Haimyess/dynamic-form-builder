<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import type { FormField } from '../../types/schema'

const props = defineProps<{ field: FormField }>()
const emit = defineEmits<{
  'edit': [field: FormField]
  'delete': [id: string]
}>()

const showDeleteDialog = ref(false)

const TYPE_ICONS: Record<string, string> = {
  text: 'pi-font',
  email: 'pi-at',
  tel: 'pi-phone',
  number: 'pi-hashtag',
  date: 'pi-calendar',
  textarea: 'pi-align-left',
  select: 'pi-chevron-circle-down',
  multiselect: 'pi-list',
  checkbox: 'pi-check-square',
  radio: 'pi-circle',
  file: 'pi-paperclip',
  hidden: 'pi-eye-slash',
}

function getIcon(type: string) {
  return TYPE_ICONS[type] ?? 'pi-minus'
}
</script>

<template>
  <div class="field-card">
    <button class="field-drag-handle" title="Drag to reorder"><i class="pi pi-bars" /></button>

    <div class="field-type-badge">
      <i :class="`pi ${getIcon(field.type)}`" />
    </div>

    <div class="field-info">
      <span class="field-card-label">{{ field.label || 'Untitled' }}</span>
      <div class="field-card-meta">
        <span class="meta-tag">{{ field.type }}</span>
        <span v-if="field.required" class="meta-tag required">required</span>
        <span v-if="field.visibleIf" class="meta-tag conditional">conditional</span>
        <span v-if="field.dynamicOptions" class="meta-tag dynamic">dynamic opts</span>
        <span v-if="field.colSpan && field.colSpan < 12" class="meta-tag">{{ field.colSpan }}/12</span>
      </div>
    </div>

    <div class="field-card-actions">
      <Button icon="pi pi-pencil" text rounded size="small" class="icon-btn" title="Edit field"
        @click="emit('edit', field)" />
      <Button icon="pi pi-trash" text rounded size="small" class="icon-btn danger" title="Delete field"
        @click="showDeleteDialog = true" />
    </div>
  </div>

  <!-- Delete confirm dialog -->
  <Dialog
    v-model:visible="showDeleteDialog"
    header="Delete Field"
    modal
    :closable="true"
    :style="{ width: '380px' }"
  >
    <div class="confirm-body">
      <div class="confirm-icon"><i class="pi pi-exclamation-triangle" /></div>
      <div class="confirm-text">
        <p>Delete field <strong>{{ field.label || field.id }}</strong>?</p>
        <p class="confirm-sub">This action cannot be undone.</p>
      </div>
    </div>
    <template #footer>
      <Button label="Cancel" text @click="showDeleteDialog = false" />
      <Button
        label="Delete"
        icon="pi pi-trash"
        class="delete-confirm-btn"
        @click="() => { showDeleteDialog = false; emit('delete', field.id) }"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.field-card {
  display: flex; align-items: center; gap: 0.5rem;
  padding: 0.45rem 0.6rem; background: #f7f6f3;
  border: 1px solid #ece9e2; border-radius: 6px; transition: border-color 0.15s;
}
.field-card:hover { border-color: #d4cfc5; background: #f2ede4; }

.field-drag-handle {
  cursor: grab; background: none; border: none; padding: 2px;
  color: #ccc6ba; font-size: 0.7rem; display: flex; align-items: center;
  border-radius: 3px; flex-shrink: 0;
}
.field-drag-handle:active { cursor: grabbing; }
.field-drag-handle:hover { color: #8b7355; }

.field-type-badge {
  width: 26px; height: 26px; background: #fff; border: 1px solid #ddd9d1;
  border-radius: 5px; display: flex; align-items: center; justify-content: center;
  color: #7a7468; font-size: 0.7rem; flex-shrink: 0;
}

.field-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.2rem; }
.field-card-label { font-size: 0.8rem; font-weight: 500; color: #2c2a25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.field-card-meta { display: flex; gap: 0.3rem; flex-wrap: wrap; }

.meta-tag { font-size: 0.65rem; font-weight: 500; color: #999891; background: #ece9e2; padding: 1px 6px; border-radius: 3px; }
.meta-tag.required { background: #fdf1ec; color: #b05a3a; }
.meta-tag.conditional { background: #eef3fd; color: #4a72c4; }
.meta-tag.dynamic { background: #edfbf3; color: #2a7a4f; }

.field-card-actions { display: flex; gap: 0.1rem; flex-shrink: 0; }
:deep(.icon-btn.p-button) { color: #ccc6ba; padding: 0.2rem !important; width: 26px; height: 26px; }
:deep(.icon-btn.p-button:hover) { color: #3d3b35 !important; background: #fff !important; }
:deep(.icon-btn.danger.p-button:hover) { color: #b05a3a !important; background: #fdf1ec !important; }

/* confirm dialog */
.confirm-body { display: flex; align-items: flex-start; gap: 1rem; padding: 0.5rem 0; }
.confirm-icon { font-size: 1.4rem; color: #b05a3a; flex-shrink: 0; padding-top: 2px; }
.confirm-text p { margin: 0 0 0.3rem; font-size: 0.88rem; color: #2c2a25; }
.confirm-sub { font-size: 0.78rem !important; color: #7a7468 !important; }
:deep(.delete-confirm-btn.p-button) { background: #b05a3a !important; border-color: #b05a3a !important; }
:deep(.delete-confirm-btn.p-button:hover) { background: #923f24 !important; border-color: #923f24 !important; }
</style>
