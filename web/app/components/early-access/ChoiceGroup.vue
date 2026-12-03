<script setup lang="ts">
import type { ExclusiveOption } from '@weighrelay/shared'

const props = withDefaults(
  defineProps<{
    name: string
    legend: string
    options: ExclusiveOption[]
    multiple?: boolean
    required?: boolean
    hint?: string
    error?: string | null
    optionalLabel?: string
  }>(),
  { multiple: false, required: false, hint: undefined, error: null, optionalLabel: 'optional' },
)

const single = defineModel<string | null>('value', { default: null })
const many = defineModel<string[]>('values', { default: () => [] })
const emit = defineEmits<{ change: [] }>()

const uid = useId()
const errorId = `${uid}-error`
const hintId = `${uid}-hint`
const describedBy = computed(() => [props.hint ? hintId : '', props.error ? errorId : ''].filter(Boolean).join(' ') || undefined)
const fieldset = ref<HTMLFieldSetElement | null>(null)

function isChecked(id: string): boolean {
  return props.multiple ? many.value.includes(id) : single.value === id
}

function onToggle(option: ExclusiveOption, checked: boolean) {
  if (!props.multiple) {
    single.value = option.id
  } else if (!checked) {
    many.value = many.value.filter((id) => id !== option.id)
  } else if (option.exclusive) {
    many.value = [option.id]
  } else {
    const exclusive = new Set(props.options.filter((o) => o.exclusive).map((o) => o.id))
    many.value = [...many.value.filter((id) => !exclusive.has(id)), option.id]
  }
  emit('change')
}

defineExpose({ focus: () => fieldset.value?.querySelector('input')?.focus() })
</script>

<template>
  <fieldset ref="fieldset" :aria-describedby="describedBy">
    <legend class="text-base font-semibold text-slate-900">
      {{ legend }}
      <span v-if="!required" class="ml-1 text-sm font-normal text-slate-500">({{ optionalLabel }})</span>
    </legend>
    <p v-if="hint" :id="hintId" class="mt-1 text-sm text-slate-500">{{ hint }}</p>
    <div
      class="mt-3 flex flex-wrap gap-2"
      :role="multiple ? 'group' : 'radiogroup'"
      :aria-required="!multiple && required ? 'true' : undefined"
      :aria-invalid="error ? 'true' : undefined"
    >
      <label
        v-for="option in options"
        :key="option.id"
        class="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-[0.95rem] font-medium text-slate-800 transition-colors select-none hover:border-slate-400 has-[:checked]:border-accent-700 has-[:checked]:bg-accent-50 has-[:checked]:text-accent-900 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-700"
        :class="error ? 'border-red-300' : ''"
      >
        <input
          class="peer sr-only"
          :type="multiple ? 'checkbox' : 'radio'"
          :name="name"
          :value="option.id"
          :checked="isChecked(option.id)"
          @change="onToggle(option, ($event.target as HTMLInputElement).checked)"
        />
        <AppIcon name="check" class="hidden size-4 text-accent-700 peer-checked:block" />
        {{ option.label }}
      </label>
    </div>
    <p v-if="error" :id="errorId" class="field-error">{{ error }}</p>
  </fieldset>
</template>
