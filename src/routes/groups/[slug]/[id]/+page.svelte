<script lang="ts">
	import ForumTopic from '#lib/components/ForumTopic.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ForumTopic topic={data.topic} under={{ icon: 'groups', label: data.group.name, href: `/groups/${data.group.slug}` }} />
