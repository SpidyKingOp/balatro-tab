<script lang="ts">
    import { Toggle } from "@imput/helium-prism";
    import { t } from "../i18n";
    import { grow } from "../motion";
    import { grant, WEB } from "../permissions.svelte";
    import type { Settings } from "../storage.svelte";
    import Row from "../Row.svelte";
    import Segmented from "../Segmented.svelte";
    import Slider from "../Slider.svelte";
    import RangeRow from "./RangeRow.svelte";
    import Swatches from "../Swatches.svelte";
    import Section from "./Section.svelte";
    import List from "./List.svelte";
    import PermToggle from "./PermToggle.svelte";

    type Props = {
        settings: Settings;
        themeSource: "policy" | "own" | "no-access" | "no-policy" | null;
        emphasize: () => void;
        advanced: boolean;
    };
    let { settings = $bindable(), themeSource, emphasize, advanced }: Props = $props();

    const themePresets = ["#de443b", "#c5221f", "#3450d1", "#1a73e8", "#0b8043", "#e8710a", "#9334e6"].map((c) => ({
        value: c,
        label: c,
        color: c,
    }));
</script>

<Section title="Balatro">
    <List>
        <Toggle
            bind:checked={settings.balatroCard}
            onchange={emphasize}
            name="Ace of Spades card"
            desc="Interactive Balatro menu card you can grab and fling"
        />
        <Toggle
            bind:checked={settings.balatroCrt}
            onchange={emphasize}
            name="CRT effect"
            desc="Phosphor shadow mask, scanlines, bloom, and analog grain"
        />
        {#if advanced}
            <div class="more" transition:grow>
                {#if settings.balatroCard && settings.balatroCrt}
                    <Toggle
                        bind:checked={settings.balatroCardCrt}
                        onchange={emphasize}
                        name="Blend card into CRT"
                        desc="Render the card underneath the same screen CRT scanlines and mask"
                    />
                {/if}
                <RangeRow
                    name={t("blur")}
                    desc="Soften the shader background"
                    bind:value={settings.balatroBlur}
                    min={0}
                    max={40}
                    step={2}
                    defaultValue={0}
                    format={(v) => `${v}px`}
                    oninput={emphasize}
                />
                {#if settings.balatroCrt}
                    <div class="more" transition:grow>
                        <Toggle
                            bind:checked={settings.balatroCrtOverBlur}
                            onchange={emphasize}
                            name="CRT on top of blur"
                            desc="Apply blur to the shader underneath crisp CRT scanlines"
                        />
                        <Toggle
                            bind:checked={settings.balatroCrtCurve}
                            onchange={emphasize}
                            name="Curved CRT display"
                            desc="Convex outward screen curvature and edge aberration"
                        />
                        {#if settings.balatroCrtCurve}
                            <div class="more" transition:grow>
                                <RangeRow
                                    name="Curvature"
                                    desc="Strength of the CRT screen curve"
                                    bind:value={settings.balatroCrtCurveAmount}
                                    min={0.2}
                                    max={1.8}
                                    step={0.05}
                                    defaultValue={1}
                                    format={(v) => `${Math.round(v * 100)}%`}
                                    oninput={emphasize}
                                />
                            </div>
                        {/if}
                        <RangeRow
                            name="Scanlines"
                            desc="Horizontal scanline intensity"
                            bind:value={settings.balatroCrtScanlines}
                            min={0}
                            max={1.5}
                            step={0.05}
                            defaultValue={1}
                            format={(v) => `${Math.round(v * 100)}%`}
                            oninput={emphasize}
                        />
                        <RangeRow
                            name="Phosphor mask"
                            desc="RGB shadow mask and aperture grille strength"
                            bind:value={settings.balatroCrtMask}
                            min={0}
                            max={1.5}
                            step={0.05}
                            defaultValue={1}
                            format={(v) => `${Math.round(v * 100)}%`}
                            oninput={emphasize}
                        />
                        <RangeRow
                            name="Bloom"
                            desc="Phosphor glow and luminous halation"
                            bind:value={settings.balatroCrtBloom}
                            min={0}
                            max={1.5}
                            step={0.05}
                            defaultValue={1}
                            format={(v) => `${Math.round(v * 100)}%`}
                            oninput={emphasize}
                        />
                        <RangeRow
                            name="Analog noise"
                            desc="Static grain and scanline interference"
                            bind:value={settings.balatroCrtNoise}
                            min={0}
                            max={1.5}
                            step={0.05}
                            defaultValue={1}
                            format={(v) => `${Math.round(v * 100)}%`}
                            oninput={emphasize}
                        />
                        <RangeRow
                            name="Vignette"
                            desc="Darkening toward the screen edges"
                            bind:value={settings.balatroCrtVignette}
                            min={0}
                            max={1.5}
                            step={0.05}
                            defaultValue={1}
                            format={(v) => `${Math.round(v * 100)}%`}
                            oninput={emphasize}
                        />
                    </div>
                {/if}
            </div>
        {/if}
    </List>
</Section>

<Section title={t("appearance")}>
    <List>
        <Row name={t("position")} desc={t("where_the_search_and")}>
            <Segmented
                small
                options={[
                    { value: "left", label: t("left") },
                    { value: "center", label: t("center") },
                    { value: "right", label: t("right") },
                ]}
                bind:value={settings.align}
                label={t("position")}
                onchange={emphasize}
            />
        </Row>
        <RangeRow
            name="Vertical position"
            desc="Move the card, search bar, and shortcuts up or down together"
            bind:value={settings.verticalOffset}
            min={-200}
            max={200}
            step={4}
            defaultValue={52}
            format={(v) => `${v}px`}
            oninput={emphasize}
        />
        <Toggle bind:checked={settings.quiet} onchange={emphasize} name={t("focus_mode")} desc={t("only_the_logo_and")} />
        {#if advanced}
            <div class="more" transition:grow>
                <Toggle bind:checked={settings.idleFade} name={t("fade_when_idle")} desc={t("shortcuts_and_the_top_bar")} />
            </div>
        {/if}
        {#if !WEB}
            <PermToggle
                bind:checked={settings.browserTheme}
                request={() => grant("policy")}
                keep
                onchange={emphasize}
                name={t("browser_colors")}
                desc={themeSource === "no-access"
                    ? t("allow_access_to_file")
                    : themeSource === "own" || themeSource === "no-policy"
                      ? t("no_theme_policy_found")
                      : t("follow_the_browser_theme")}
            />
            {#if settings.browserTheme && themeSource && themeSource !== "policy"}
                <div class="more" transition:grow>
                    <Row name={t("theme_color")}>
                        <Swatches
                            bind:value={settings.themeColor}
                            presets={themePresets}
                            label={t("theme_color")}
                            onchange={emphasize}
                        />
                    </Row>
                </div>
            {/if}
        {/if}
    </List>
</Section>

<Section title={t("effects")}>
    <List>
        <Slider
            label={t("effects")}
            options={[
                { value: "performance", label: t("fx_performance"), desc: t("fx_performance_desc") },
                { value: "balanced", label: t("fx_balanced"), desc: t("fx_balanced_desc") },
                { value: "beauty", label: t("fx_beauty"), desc: t("fx_beauty_desc") },
            ]}
            bind:value={settings.effects}
            onchange={() => {
                settings.effectsChosen = true;
                settings.effectsAuto = false;
            }}
        />
    </List>
</Section>
