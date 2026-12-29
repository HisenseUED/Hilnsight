<script setup lang="ts">
import type { ConversationScene, Decision } from '@/types/conversation'
import UserMessage from '@/components/conversation/UserMessage.vue'
import AssistantMessage from '@/components/conversation/AssistantMessage.vue'

const props = defineProps<{
  scene: ConversationScene
  /** 智能体正在回复：最后一轮以「运行中」状态呈现 */
  running?: boolean
}>()
const emit = defineEmits<{
  (e: 'open-artifact', id: string): void
  (e: 'follow-up', text: string): void
  (e: 'clarify-submit', values: Record<string, unknown>): void
  (e: 'clarify-skip'): void
  (e: 'quote', text: string): void
  (e: 'confirm-decide', turnId: string, decision: Decision): void
}>()
</script>

<template>
  <div class="flow">
    <template v-for="(turn, i) in scene.turns" :key="turn.id">
      <div class="flow__turn" :data-turn-index="i">
        <UserMessage v-if="turn.userText" :text="turn.userText" :attachments="turn.attachments" />
        <AssistantMessage
          v-if="turn.assistant"
          :message="turn.assistant"
          :execution="turn.execution"
          :running="!!props.running && i === scene.turns.length - 1"
          @open-artifact="emit('open-artifact', $event)"
          @follow-up="emit('follow-up', $event)"
          @clarify-submit="emit('clarify-submit', $event)"
          @clarify-skip="emit('clarify-skip')"
          @quote="emit('quote', $event)"
          @confirm-decide="emit('confirm-decide', turn.id, $event)"
        />
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.flow {
  display: flex;
  flex-direction: column;
  gap: var(--ads-gap-turn);
}

.flow__turn {
  display: flex;
  flex-direction: column;
  gap: var(--ads-gap-turn);
}
</style>
