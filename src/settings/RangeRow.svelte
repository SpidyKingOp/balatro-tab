<script lang="ts">
    import Row from "../Row.svelte";

    let {
        name,
        desc = "",
        value = $bindable(),
        min,
        max,
        step = 1,
        defaultValue,
        format = (v: number) => `${v}`,
        oninput,
    }: {
        name: string;
        desc?: string;
        value: number;
        min: number;
        max: number;
        step?: number;
        defaultValue?: number;
        format?: (v: number) => string;
        oninput?: () => void;
    } = $props();
</script>

<Row {name} {desc}>
    <div class="range-wrap">
        {#if defaultValue !== undefined && value !== defaultValue}
            <button
                type="button"
                class="reset-btn"
                title="Reset to default"
                aria-label="Reset {name} to default"
                onclick={() => {
                    value = defaultValue;
                    oninput?.();
                }}>
                ↺
            </button>
        {/if}
        <input
            type="range"
            {min}
            {max}
            {step}
            bind:value
            oninput={() => oninput?.()}
            aria-label={name}
        />
        <span class="range-val">{format(value)}</span>
    </div>
</Row>

<style>
    .range-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    input[type="range"] {
        accent-color: var(--accent, currentColor);
        cursor: pointer;
    }

    .range-val {
        min-width: 46px;
        text-align: right;
        font-variant-numeric: tabular-nums;
        font-size: 12px;
        color: var(--secondary);
    }

    .reset-btn {
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        padding: 0;
        border: none;
        border-radius: 999px;
        background: var(--helium-elevated-7);
        color: var(--secondary);
        font-size: 12px;
        cursor: pointer;
        transition: background-color 0.15s, color 0.15s;
    }

    .reset-btn:hover {
        background: var(--helium-elevated-10);
        color: var(--primary);
    }
</style>
