import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import {
	ClosedCaption,
	ClosedCaptionFilled,
	Fullscreen,
	FullscreenExit,
	PauseFilled,
	PictureInPictureAlt,
	PictureInPictureAltFilled,
	PlayArrowFilled,
	Replay,
	Settings,
	SettingsFilled,
	VolumeDownFilled,
	VolumeOffFilled,
	VolumeUpFilled,
} from "../enums/icons.enum"
import { BrButton } from "../components/button/button"
import { BrElement } from "../components/element/element"
import { BrPopover } from "../components/popover/popover"
import { BrSlider } from "../components/slider/slider"
import { BrTooltip } from "../components/tooltip/tooltip"
import { BrVideo } from "../components/video/video"

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("BrVideo", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		;(document as unknown as { fullscreenElement: MockElement | null }).fullscreenElement = null
		;(document as unknown as {
			pictureInPictureElement: MockElement | null
		}).pictureInPictureElement = null
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it("exports expected static constants", () => {
		expect(BrVideo.Classes.Video).toBe("br:video")
		expect(BrVideo.Attributes).toEqual({
			State: "br:state",
			Controls: "br:controls",
			Fit: "br:fit",
		})
		expect(BrVideo.State).toEqual({
			Idle: "idle",
			Playing: "playing",
			Paused: "paused",
			Ended: "ended",
			Error: "error",
		})
		expect(BrVideo.Fit).toEqual({
			Contain: "contain",
			Cover: "cover",
			Fill: "fill",
		})
		expect(BrVideo.Preload).toEqual({
			None: "none",
			Metadata: "metadata",
			Auto: "auto",
		})
		expect(BrVideo.Controls).toEqual({
			Custom: "custom",
			Native: "native",
		})
	})

	it("renders <video>, sources, tracks, overlay slot, parts, fit, and controls modes", () => {
		const controlsMode = new State<boolean | "custom" | "native">(BrVideo.Controls.Custom)
		const fit = new State<"contain" | "cover" | "fill">(BrVideo.Fit.Cover)
		const aspectRatio = new State("16 / 9")

		const player = new BrVideo({
			sources: [
				{ src: "https://example.com/a.mp4", type: "video/mp4" },
				{ src: "https://example.com/a.webm", type: "video/webm" },
			],
			tracks: [
				{
					src: "https://example.com/en.vtt",
					label: "English",
					srclang: "en",
					default: true,
				},
			],
			poster: "https://example.com/poster.jpg",
			fit,
			aspectRatio,
			controls: controlsMode,
			overlay: [new BrElement("span", {}, ["Live Badge"])],
			parts: {
				video: { attributes: { "data-part": "vid" } },
				controls: { attributes: { "data-part": "hud" } },
				overlay: { attributes: { "data-part": "ov" } },
			},
		})

		const root = player.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		expect(root.tagName).toBe("DIV")
		expect(root.classList.contains("br:video")).toBe(true)
		expect(root.getAttribute("role")).toBe("region")
		expect(root.getAttribute("tabindex")).toBe("0")
		expect(root.getAttribute("br:state")).toBe("idle")
		expect(root.getAttribute("br:controls")).toBe("visible")
		expect(root.getAttribute("br:fit")).toBe("cover")
		expect(root.style.getPropertyValue("--br-video-aspect-ratio")).toBe("16 / 9")

		const video = findFirst(root, el => el.tagName === "VIDEO")!
		expect(video).toBeDefined()
		expect(video.getAttribute("data-part")).toBe("vid")
		expect(video.getAttribute("poster")).toBe("https://example.com/poster.jpg")
		expect(video.getAttribute("preload")).toBe("metadata")
		expect(video.getAttribute("controls")).toBeNull()

		const sources = findAll(video, el => el.tagName === "SOURCE")
		const tracks = findAll(video, el => el.tagName === "TRACK")
		expect(sources.length).toBe(2)
		expect(sources[0]!.getAttribute("type")).toBe("video/mp4")
		expect(tracks.length).toBe(1)
		expect(tracks[0]!.getAttribute("label")).toBe("English")

		const overlay = findFirst(root, el => el.getAttribute("br:slot") === "overlay")!
		expect(overlay.getAttribute("data-part")).toBe("ov")
		expect(overlay.textContent).toBe("Live Badge")

		const controls = findFirst(root, el => el.getAttribute("br:layer") === "controls")!
		expect(controls.getAttribute("data-part")).toBe("hud")

		controlsMode.set(BrVideo.Controls.Native)
		expect(root.getAttribute("br:controls")).toBe("native")
		expect(video.getAttribute("controls")).toBe("")

		controlsMode.set(false)
		expect(root.getAttribute("br:controls")).toBe("none")
		expect(video.getAttribute("controls")).toBeNull()

		fit.set(BrVideo.Fit.Fill)
		expect(root.getAttribute("br:fit")).toBe("fill")

		player.remove()
	})

	it("handles play, pause, ended replay, buffering, error retry, and rejected play()", async () => {
		const playing = new State(false)
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			playing,
		})
		const root = player.element() as unknown as MockElement
		const video = player.videoElement as unknown as MockElement

		const centerBtn = findFirst(root, el => el.getAttribute("br:action") === "center-play")
		expect(centerBtn).toBeUndefined()

		const playBtn = findFirst(root, el => el.getAttribute("br:action") === "play")!
		const playIconPath = findFirst(playBtn, el => el.tagName === "PATH")!
		expect(playIconPath.getAttribute("d")).toBe(PlayArrowFilled)

		playBtn.dispatchEvent({ type: "click" })
		expect(player.isPlaying).toBe(true)
		expect(playing.value).toBe(true)
		expect(root.getAttribute("br:state")).toBe("playing")
		expect(playIconPath.getAttribute("d")).toBe(PauseFilled)

		playing.set(false)
		expect(player.isPlaying).toBe(false)
		expect(root.getAttribute("br:state")).toBe("paused")
		expect(playIconPath.getAttribute("d")).toBe(PlayArrowFilled)

		// Buffering state toggles BrCircularProgressIndicator & indeterminate BrLinearProgressIndicator
		const circularSpinner = findFirst(
			root,
			el => el.classList.contains("br:circular-progress-indicator")
		)!
		const linearBar = findFirst(
			root,
			el => el.classList.contains("br:linear-progress-indicator")
		)!
		expect(circularSpinner).toBeDefined()
		expect(linearBar).toBeDefined()

		video.dispatchEvent({ type: "waiting" })
		expect(player.isBuffering).toBe(true)
		expect(root.getAttribute("aria-busy")).toBe("true")
		expect(linearBar.getAttribute("br:indeterminate")).toBe("")
		video.dispatchEvent({ type: "canplay" })
		expect(player.isBuffering).toBe(false)
		expect(root.getAttribute("aria-busy")).toBeNull()
		expect(linearBar.getAttribute("br:indeterminate")).toBeNull()

		// Ended state & replay from 0
		video.duration = 20
		video.dispatchEvent({ type: "durationchange" })
		video.currentTime = 20
		video.paused = true
		video.ended = true
		video.dispatchEvent({ type: "ended" })
		expect(player.isEnded).toBe(true)
		expect(root.getAttribute("br:state")).toBe("ended")
		expect(playIconPath.getAttribute("d")).toBe(Replay)

		playBtn.dispatchEvent({ type: "click" })
		expect(video.currentTime).toBe(0)
		expect(player.isPlaying).toBe(true)

		// Error & retry button
		video.paused = true
		video.dispatchEvent({ type: "error" })
		expect(root.getAttribute("br:state")).toBe("error")
		const errorBox = findFirst(root, el => el.getAttribute("br:error") === "")!
		const retryBtn = findFirst(errorBox, el => el.tagName === "BUTTON")!
		const prevLoads = video.loadCalls
		retryBtn.dispatchEvent({ type: "click" })
		expect(video.loadCalls).toBe(prevLoads + 1)
		expect(player.isPlaying).toBe(true)

		// Rejected play() recovers cleanly
		video.paused = true
		video.dispatchEvent({ type: "pause" })
		video.playResult = Promise.reject(new Error("Autoplay blocked"))
		await player.play()
		expect(player.isPlaying).toBe(false)
		expect(playing.value).toBe(false)

		player.remove()
	})

	it("syncs scrubber, currentTime State, buffered bar, and remaining-time toggle", () => {
		const currentTime = new State(0)
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			currentTime,
		})
		const root = player.element() as unknown as MockElement
		const video = player.videoElement as unknown as MockElement

		video.duration = 120
		video.buffered = {
			length: 1,
			start: () => 0,
			end: () => 60,
		}
		video.dispatchEvent({ type: "loadedmetadata" })

		const linearBar = findFirst(
			root,
			el => el.classList.contains("br:linear-progress-indicator")
		)!
		expect(linearBar.style.getPropertyValue("--br-linear-progress-buffer")).toBe("0.5")

		const timeBtn = findFirst(root, el => el.getAttribute("br:time") === "")!
		expect(timeBtn.textContent).toBe("0:00 / 2:00")

		const scrubber = findFirst(
			root,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Seek"
		)!
		scrubber.value = "30"
		scrubber.dispatchEvent({ type: "input" })
		expect(currentTime.value).toBe(30)
		expect(video.currentTime).toBe(30)
		expect(timeBtn.textContent).toBe("0:30 / 2:00")

		// Remaining time toggle
		timeBtn.dispatchEvent({ type: "click" })
		expect(timeBtn.textContent).toBe("-1:30 / 2:00")

		// External State update seeks video
		currentTime.set(45)
		expect(video.currentTime).toBe(45)
		expect(timeBtn.textContent).toBe("-1:15 / 2:00")

		// Timeupdate ignored while actively scrubbing
		scrubber.dispatchEvent({ type: "pointerdown" })
		video.currentTime = 99
		video.dispatchEvent({ type: "timeupdate" })
		expect(currentTime.value).toBe(45)
		scrubber.dispatchEvent({ type: "pointerup" })

		player.remove()
	})

	it("opens volume BrPopover lazily and syncs volume slider, mute toggle, and VolumeOff/Down/Up icons", async () => {
		const volume = new State(0.8)
		const muted = new State(false)
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			volume,
			muted,
		})
		const root = player.element() as unknown as MockElement
		document.body.append(root as unknown as Node)

		const volumeBtn = findFirst(root, el => el.getAttribute("br:action") === "volume")!
		const volumePath = findFirst(volumeBtn, el => el.tagName === "PATH")!

		// Volume BrPopover is not mounted in DOM while closed
		expect(findFirst(root, el => el.getAttribute("br:popover") === "volume")).toBeUndefined()
		expect(volumeBtn.getAttribute("aria-expanded")).toBe("false")
		expect(volumePath.getAttribute("d")).toBe(VolumeUpFilled)

		volume.set(0.3)
		expect(volumePath.getAttribute("d")).toBe(VolumeDownFilled)

		// Clicking volume button opens floating BrPopover with mute toggle and horizontal slider
		volumeBtn.dispatchEvent({ type: "click" })
		const popover = findFirst(root, el => el.getAttribute("br:popover") === "volume")!
		expect(popover).toBeDefined()
		expect(popover.popoverOpen).toBe(true)
		expect(volumeBtn.getAttribute("aria-expanded")).toBe("true")

		const muteBtn = findFirst(popover, el => el.getAttribute("br:action") === "mute")!
		const mutePath = findFirst(muteBtn, el => el.tagName === "PATH")!
		const volSlider = findFirst(
			popover,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Volume"
		)!
		expect(mutePath.getAttribute("d")).toBe(VolumeDownFilled)

		muteBtn.dispatchEvent({ type: "click" })
		expect(muted.value).toBe(true)
		expect(player.isMuted).toBe(true)
		expect(muteBtn.getAttribute("aria-pressed")).toBe("true")
		expect(mutePath.getAttribute("d")).toBe(VolumeOffFilled)
		expect(volumePath.getAttribute("d")).toBe(VolumeOffFilled)
		expect(volSlider.value).toBe("0")

		// Dragging volume slider above 0 unmutes
		volSlider.value = "0.6"
		volSlider.dispatchEvent({ type: "input" })
		expect(muted.value).toBe(false)
		expect(volume.value).toBe(0.6)
		expect(mutePath.getAttribute("d")).toBe(VolumeUpFilled)
		expect(volumePath.getAttribute("d")).toBe(VolumeUpFilled)

		// Clicking volume trigger again closes and unmounts popover
		volumeBtn.dispatchEvent({ type: "click" })
		await Promise.resolve()
		expect(volumeBtn.getAttribute("aria-expanded")).toBe("false")
		expect(findFirst(root, el => el.getAttribute("br:popover") === "volume")).toBeUndefined()

		player.remove()
	})

	it("opens themed settings BrMenu lazily with nested Speed/Captions BrSubMenus, Loop, and Download", async () => {
		const playbackRate = new State(1)
		const loop = new State(false)
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			playbackRate,
			loop,
			allowDownload: true,
			tracks: [
				{ src: "https://example.com/en.vtt", label: "English", srclang: "en" },
				{ src: "https://example.com/id.vtt", label: "Indonesian", srclang: "id" },
			],
		})

		const root = player.element() as unknown as MockElement
		document.body.append(root as unknown as Node)
		const video = player.videoElement as unknown as MockElement
		video.textTracks = [{ mode: "disabled" }, { mode: "disabled" }]

		const ccBtn = findFirst(root, el => el.getAttribute("br:action") === "captions")!
		const ccPath = findFirst(ccBtn, el => el.tagName === "PATH")!
		expect(ccPath.getAttribute("d")).toBe(ClosedCaption)

		const settingsBtn = findFirst(root, el => el.getAttribute("br:action") === "settings")!
		const settingsPath = findFirst(settingsBtn, el => el.tagName === "PATH")!
		expect(settingsPath.getAttribute("d")).toBe(Settings)
		// Settings BrMenu is not mounted in DOM while closed
		expect(findFirst(root, el => el.classList.contains("br:menu"))).toBeUndefined()

		settingsBtn.dispatchEvent({ type: "click" })
		let menu = findFirst(root, el => el.classList.contains("br:menu"))!
		expect(menu).toBeDefined()
		expect(menu.popoverOpen).toBe(true)
		expect(settingsBtn.getAttribute("aria-expanded")).toBe("true")
		expect(settingsPath.getAttribute("d")).toBe(SettingsFilled)
		// Settings BrMenu follows page theme rather than forced dark HUD surface
		expect(menu.style.getPropertyValue("--br-config-color-surface")).toBe("")
		// Nested submenu popovers stay out of DOM until opened
		expect(findAll(menu, el => el.classList.contains("br:menu")).length).toBe(1)

		const speedTrigger = findFirst(
			menu,
			el => el.getAttribute("aria-haspopup") === "menu" && el.textContent.includes("Speed")
		)!
		speedTrigger.dispatchEvent({ type: "click" })
		const rateBtn = findFirst(
			menu,
			el => el.getAttribute("role") === "menuitemradio" && el.textContent === "1.5x"
		)!
		rateBtn.dispatchEvent({ type: "click" })
		expect(playbackRate.value).toBe(1.5)
		expect(video.playbackRate).toBe(1.5)
		await Promise.resolve()
		expect(findFirst(root, el => el.classList.contains("br:menu"))).toBeUndefined()

		settingsBtn.dispatchEvent({ type: "click" })
		menu = findFirst(root, el => el.classList.contains("br:menu"))!
		const loopBtn = findFirst(
			menu,
			el => el.getAttribute("role") === "menuitemcheckbox" && el.textContent === "Loop"
		)!
		loopBtn.dispatchEvent({ type: "click" })
		expect(loop.value).toBe(true)
		expect(video.loop).toBe(true)
		await Promise.resolve()
		expect(findFirst(root, el => el.classList.contains("br:menu"))).toBeUndefined()

		settingsBtn.dispatchEvent({ type: "click" })
		menu = findFirst(root, el => el.classList.contains("br:menu"))!
		const captionsTrigger = findFirst(
			menu,
			el => el.getAttribute("aria-haspopup") === "menu" && el.textContent.includes("Captions")
		)!
		captionsTrigger.dispatchEvent({ type: "click" })
		const idTrackBtn = findFirst(
			menu,
			el => el.getAttribute("role") === "menuitemradio" && el.textContent === "Indonesian"
		)!
		idTrackBtn.dispatchEvent({ type: "click" })
		expect(video.textTracks[0]!.mode).toBe("disabled")
		expect(video.textTracks[1]!.mode).toBe("showing")
		expect(ccPath.getAttribute("d")).toBe(ClosedCaptionFilled)
		await Promise.resolve()
		expect(findFirst(root, el => el.classList.contains("br:menu"))).toBeUndefined()
		expect(settingsPath.getAttribute("d")).toBe(Settings)

		settingsBtn.dispatchEvent({ type: "click" })
		menu = findFirst(root, el => el.classList.contains("br:menu"))!
		const dlLink = findFirst(menu, el => el.tagName === "A")!
		expect(dlLink).toBeDefined()
		expect(dlLink.getAttribute("href")).toBe("https://example.com/clip.mp4")

		player.remove()
	})

	it("handles fullscreen, PiP, touchscreen double-tap seeking, and dblclick fullscreen", async () => {
		vi.useFakeTimers()
		const fullscreen = new State(false)
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			fullscreen,
			doubleTapSeek: 10,
		})
		const root = player.element() as unknown as MockElement
		document.body.append(root as unknown as Node)
		const video = player.videoElement as unknown as MockElement
		const stage = findFirst(root, el => el.getAttribute("br:layer") === "stage")!
		stage.rect = { left: 0, right: 300, top: 0, bottom: 200 }
		video.duration = 100
		video.dispatchEvent({ type: "durationchange" })

		// Fullscreen toggle
		const fsBtn = findFirst(root, el => el.getAttribute("br:action") === "fullscreen")!
		const fsPath = findFirst(fsBtn, el => el.tagName === "PATH")!
		expect(fsPath.getAttribute("d")).toBe(Fullscreen)
		await fsBtn.dispatchEvent({ type: "click" })
		expect(player.isFullscreen).toBe(true)
		expect(fullscreen.value).toBe(true)
		expect(fsPath.getAttribute("d")).toBe(FullscreenExit)

		// Mouse double-click toggles fullscreen off
		video.dispatchEvent({ type: "dblclick", bubbles: true })
		expect(player.isFullscreen).toBe(false)
		expect(fullscreen.value).toBe(false)
		expect(fsPath.getAttribute("d")).toBe(Fullscreen)

		// PiP toggle
		const pipBtn = findFirst(root, el => el.getAttribute("br:action") === "pip")!
		const pipPath = findFirst(pipBtn, el => el.tagName === "PATH")!
		expect(pipPath.getAttribute("d")).toBe(PictureInPictureAlt)
		await pipBtn.dispatchEvent({ type: "click" })
		expect(pipBtn.getAttribute("aria-pressed")).toBe("true")
		expect(pipPath.getAttribute("d")).toBe(PictureInPictureAltFilled)
		await player.togglePip()
		expect(pipBtn.getAttribute("aria-pressed")).toBe("false")
		expect(pipPath.getAttribute("d")).toBe(PictureInPictureAlt)

		// Touch double-tap right zone seeks forward and accumulates streak
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 260,
			bubbles: true,
		})
		vi.advanceTimersByTime(150)
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 260,
			bubbles: true,
		})
		expect(video.currentTime).toBe(10)
		expect(stage.getAttribute("br:seek-active")).toBe("forward")
		const fwdBadge = findFirst(stage, el => el.getAttribute("br:seek") === "forward")!
		expect(fwdBadge.textContent).toBe("+10s")

		// Consecutive tap within streak window adds another +10s
		vi.advanceTimersByTime(200)
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 270,
			bubbles: true,
		})
		expect(video.currentTime).toBe(20)
		expect(fwdBadge.textContent).toBe("+20s")

		vi.advanceTimersByTime(700)
		expect(stage.getAttribute("br:seek-active")).toBeNull()

		// Touch double-tap left zone seeks backward
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 30,
			bubbles: true,
		})
		vi.advanceTimersByTime(100)
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 35,
			bubbles: true,
		})
		expect(video.currentTime).toBe(10)
		expect(stage.getAttribute("br:seek-active")).toBe("backward")

		// Touch tap pauses and reveals hidden controls while playing (and ignores touch pointermove/leave)
		await player.play()
		vi.advanceTimersByTime(2500)
		expect(root.getAttribute("br:controls")).toBe("hidden")

		root.dispatchEvent({
			type: "pointermove",
			pointerType: "touch",
			clientX: 140,
			clientY: 100,
		})
		expect(root.getAttribute("br:controls")).toBe("hidden")

		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 150,
			bubbles: true,
		})
		expect(player.isPlaying).toBe(false)
		expect(root.getAttribute("br:state")).toBe("paused")
		expect(root.getAttribute("br:controls")).toBe("visible")

		// Synthetic click right after touch pointerup is suppressed
		stage.dispatchEvent({ type: "click", bubbles: true })
		expect(player.isPlaying).toBe(false)

		// Touch tap resumes playback and touch pointerleave does not trigger 400ms hide
		vi.advanceTimersByTime(450)
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 150,
			bubbles: true,
		})
		expect(player.isPlaying).toBe(true)
		expect(root.getAttribute("br:state")).toBe("playing")
		root.dispatchEvent({ type: "pointerleave", pointerType: "touch" })
		vi.advanceTimersByTime(400)
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(2100)
		expect(root.getAttribute("br:controls")).toBe("hidden")

		// Single touch tap on side zone pauses after double-tap window and reveals controls
		stage.dispatchEvent({
			type: "pointerup",
			pointerType: "touch",
			clientX: 260,
			bubbles: true,
		})
		vi.advanceTimersByTime(259)
		expect(player.isPlaying).toBe(true)
		vi.advanceTimersByTime(1)
		expect(player.isPlaying).toBe(false)
		expect(root.getAttribute("br:controls")).toBe("visible")

		player.remove()
	})

	it("supports keyboard shortcuts while respecting inputs and buttons", () => {
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			seekStep: 5,
			doubleTapSeek: 10,
			tracks: [{ src: "https://example.com/en.vtt", label: "English" }],
		})
		const root = player.element() as unknown as MockElement
		document.body.append(root as unknown as Node)
		const video = player.videoElement as unknown as MockElement
		video.duration = 100
		video.dispatchEvent({ type: "durationchange" })
		video.textTracks = [{ mode: "disabled" }]

		root.dispatchEvent({ type: "keydown", key: " " })
		expect(player.isPlaying).toBe(true)

		root.dispatchEvent({ type: "keydown", key: "ArrowRight" })
		expect(video.currentTime).toBe(5)

		root.dispatchEvent({ type: "keydown", key: "l" })
		expect(video.currentTime).toBe(15)

		root.dispatchEvent({ type: "keydown", key: "j" })
		expect(video.currentTime).toBe(5)

		root.dispatchEvent({ type: "keydown", key: "5" })
		expect(video.currentTime).toBe(50)

		root.dispatchEvent({ type: "keydown", key: "End" })
		expect(video.currentTime).toBe(100)

		root.dispatchEvent({ type: "keydown", key: "Home" })
		expect(video.currentTime).toBe(0)

		root.dispatchEvent({ type: "keydown", key: "ArrowDown" })
		expect(player.volume).toBeCloseTo(0.95)

		root.dispatchEvent({ type: "keydown", key: "m" })
		expect(player.isMuted).toBe(true)

		root.dispatchEvent({ type: "keydown", key: "c" })
		expect(video.textTracks[0]!.mode).toBe("showing")

		root.dispatchEvent({ type: "keydown", key: "f" })
		expect(player.isFullscreen).toBe(true)

		root.dispatchEvent({ type: "keydown", key: "k" })
		expect(player.isPlaying).toBe(false)

		// Space on internal button is not intercepted by video shortcut
		const playBtn = findFirst(root, el => el.getAttribute("br:action") === "play")!
		root.dispatchEvent({ type: "keydown", key: " ", target: playBtn })
		expect(player.isPlaying).toBe(false)

		player.remove()
	})

	it("keeps HUD visible when paused, auto-hides while playing, pauses on popover/scrub/zero delay, and cleans up", async () => {
		vi.useFakeTimers()
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			autoHideDelay: 2000,
		})
		const root = player.element() as unknown as MockElement
		document.body.append(root as unknown as Node)
		const video = player.videoElement as unknown as MockElement
		const controls = findFirst(root, el => el.getAttribute("br:layer") === "controls")!

		// Idle state keeps controls visible regardless of inactivity or pointerleave
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(5000)
		expect(root.getAttribute("br:controls")).toBe("visible")
		root.dispatchEvent({ type: "pointerleave" })
		vi.advanceTimersByTime(1000)
		expect(root.getAttribute("br:controls")).toBe("visible")

		// Auto-hides once playing after inactivity
		await player.play()
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(1999)
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(1)
		expect(root.getAttribute("br:controls")).toBe("hidden")

		// Moving pointer inside reveals controls and resets inactivity timer
		root.dispatchEvent({ type: "pointermove", clientX: 40, clientY: 50 })
		expect(root.getAttribute("br:controls")).toBe("visible")

		// Stationary pointermove with identical coordinates does not keep resetting or re-show
		vi.advanceTimersByTime(1500)
		root.dispatchEvent({ type: "pointermove", clientX: 40, clientY: 50 })
		vi.advanceTimersByTime(500)
		expect(root.getAttribute("br:controls")).toBe("hidden")
		root.dispatchEvent({ type: "pointermove", clientX: 40, clientY: 50 })
		expect(root.getAttribute("br:controls")).toBe("hidden")

		// Pointer resting over controls still auto-hides while playing
		root.dispatchEvent({ type: "pointermove", clientX: 80, clientY: 90 })
		controls.dispatchEvent({ type: "pointerenter" })
		root.dispatchEvent({ type: "focusin" })
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(2000)
		expect(root.getAttribute("br:controls")).toBe("hidden")

		// Leaving player hides controls after 400ms while playing
		root.dispatchEvent({ type: "pointermove", clientX: 90, clientY: 95 })
		expect(root.getAttribute("br:controls")).toBe("visible")
		root.dispatchEvent({ type: "pointerleave" })
		vi.advanceTimersByTime(399)
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(1)
		expect(root.getAttribute("br:controls")).toBe("hidden")

		// Pausing while hidden reveals controls and keeps them visible
		player.pause()
		expect(root.getAttribute("br:state")).toBe("paused")
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(5000)
		expect(root.getAttribute("br:controls")).toBe("visible")
		root.dispatchEvent({ type: "pointermove", clientX: 95, clientY: 98 })
		vi.advanceTimersByTime(5000)
		expect(root.getAttribute("br:controls")).toBe("visible")
		root.dispatchEvent({ type: "pointerleave" })
		vi.advanceTimersByTime(1000)
		expect(root.getAttribute("br:controls")).toBe("visible")

		// Resuming playback and ending reveals controls and keeps them visible
		await player.play()
		vi.advanceTimersByTime(2000)
		expect(root.getAttribute("br:controls")).toBe("hidden")
		video.paused = true
		video.ended = true
		video.dispatchEvent({ type: "ended" })
		expect(root.getAttribute("br:state")).toBe("ended")
		expect(root.getAttribute("br:controls")).toBe("visible")
		vi.advanceTimersByTime(5000)
		root.dispatchEvent({ type: "pointerleave" })
		vi.advanceTimersByTime(1000)
		expect(root.getAttribute("br:controls")).toBe("visible")

		// Resume playback for popover and scrubbing checks
		video.ended = false
		await player.play()

		// Opening volume or settings popover keeps controls visible
		root.dispatchEvent({ type: "pointermove", clientX: 96, clientY: 105 })
		const volumeBtn = findFirst(root, el => el.getAttribute("br:action") === "volume")!
		volumeBtn.dispatchEvent({ type: "click" })
		vi.advanceTimersByTime(3000)
		expect(root.getAttribute("br:controls")).toBe("visible")
		const volPopover = findFirst(root, el => el.getAttribute("br:popover") === "volume")!
		volPopover.hidePopover()

		root.dispatchEvent({ type: "pointermove", clientX: 100, clientY: 110 })
		const settingsBtn = findFirst(root, el => el.getAttribute("br:action") === "settings")!
		settingsBtn.dispatchEvent({ type: "click" })
		vi.advanceTimersByTime(3000)
		expect(root.getAttribute("br:controls")).toBe("visible")

		// Scrubbing keeps controls visible until pointerup
		const settingsPopover = findFirst(root, el => el.classList.contains("br:menu"))!
		settingsPopover.hidePopover()
		const scrubber = findFirst(
			root,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Seek"
		)!
		scrubber.dispatchEvent({ type: "pointerdown" })
		vi.advanceTimersByTime(3000)
		expect(root.getAttribute("br:controls")).toBe("visible")
		scrubber.dispatchEvent({ type: "pointerup" })
		vi.advanceTimersByTime(2000)
		expect(root.getAttribute("br:controls")).toBe("hidden")

		player.remove()
		expect(root.removed).toBe(true)

		// autoHideDelay: 0 disables auto-hide even while playing
		const persistent = new BrVideo({
			src: "https://example.com/clip.mp4",
			autoHideDelay: 0,
		})
		const persistentRoot = persistent.element() as unknown as MockElement
		document.body.append(persistentRoot as unknown as Node)
		await persistent.play()
		vi.advanceTimersByTime(5000)
		expect(persistentRoot.getAttribute("br:controls")).toBe("visible")
		persistent.remove()

		// Reopening creates fresh DOM cleanly
		const reopened = player.element() as unknown as MockElement
		expect(reopened).not.toBe(root)
		expect(reopened.classList.contains("br:video")).toBe(true)
		player.remove()
	})

	it("supports BrVideo.Default and isolates internal controls from outer Button/Slider/Popover defaults", () => {
		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
		})
		const scope = new BrButton.Default({
			size: BrButton.Size.Large,
			variant: [BrButton.Variant.Filled],
		}, {}, [
			new BrSlider.Default({
				min: 20,
				max: 80,
				step: 10,
			}, {}, [
				new BrPopover.Default({
					position: BrPopover.Position.RightBottom,
				}, {}, [
					new BrTooltip.Default({
						target: BrTooltip.Target.Pointer,
						disabled: true,
					}, {}, [
						new BrVideo.Default({
							fit: BrVideo.Fit.Cover,
							allowFullscreen: false,
							autoHideDelay: 0,
						}, {}, [player]),
					]),
				]),
			]),
		])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		const root = player.element() as unknown as MockElement
		expect(root.getAttribute("br:fit")).toBe("cover")

		const fsBtn = findFirst(root, el => el.getAttribute("br:action") === "fullscreen")!
		expect(fsBtn.style.getPropertyValue("display")).toBe("none")

		// Internal buttons & sliders must ignore outer BrButton.Default / BrSlider.Default
		const playBtn = findFirst(root, el => el.getAttribute("br:action") === "play")!
		expect(playBtn.getAttribute("br:size")).toBeNull()
		expect(playBtn.getAttribute("br:variant")).toBe("icon")

		const volumeBtn = findFirst(root, el => el.getAttribute("br:action") === "volume")!
		volumeBtn.dispatchEvent({ type: "click" })
		const volPopover = findFirst(root, el => el.getAttribute("br:popover") === "volume")!
		const muteBtn = findFirst(volPopover, el => el.getAttribute("br:action") === "mute")!
		expect(muteBtn.getAttribute("br:size")).toBeNull()
		expect(muteBtn.getAttribute("br:variant")).toBe("icon")

		const volSlider = findFirst(
			volPopover,
			el => el.tagName === "INPUT" && el.getAttribute("aria-label") === "Volume"
		)!
		expect(volSlider.getAttribute("min")).toBe("0")
		expect(volSlider.getAttribute("max")).toBe("1")
		expect(volSlider.getAttribute("step")).toBe("0.05")

		// Internal control tooltips must ignore outer BrTooltip.Default (pointer + disabled)
		playBtn.focusVisible = true
		playBtn.dispatchEvent({ type: "focusin", bubbles: true, target: playBtn })
		const isolatedTip = findFirst(root, el => el.classList.contains(BrTooltip.Classes.Tooltip))!
		expect(isolatedTip).toBeDefined()
		expect(isolatedTip.textContent).toBe("Play (K)")
		expect(isolatedTip.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")

		scope.remove()
	})

	it("mounts anchor tooltips inside .br:video for all controls with reactive labels and auto-hide cleanup", async () => {
		vi.useFakeTimers()
		vi.setSystemTime(Date.now() + 1000)

		const player = new BrVideo({
			src: "https://example.com/clip.mp4",
			tracks: [{ src: "https://example.com/en.vtt", label: "English", srclang: "en" }],
			autoHideDelay: 2500,
		})
		const root = player.element() as unknown as MockElement
		const video = player.videoElement as unknown as MockElement
		document.body.append(root as unknown as Node)

		const findTipInRoot = () => findFirst(
			root,
			el => el.classList.contains(BrTooltip.Classes.Tooltip)
		)
		const findTipInBody = () => (document.body as unknown as MockElement).children.find(
			c => c instanceof MockElement && c.classList.contains(BrTooltip.Classes.Tooltip)
		)

		const playBtn = findFirst(root, el => el.getAttribute("br:action") === "play")!
		const volumeBtn = findFirst(root, el => el.getAttribute("br:action") === "volume")!
		const timeBtn = findFirst(root, el => el.getAttribute("br:time") === "")!
		const ccBtn = findFirst(root, el => el.getAttribute("br:action") === "captions")!
		const settingsBtn = findFirst(root, el => el.getAttribute("br:action") === "settings")!
		const pipBtn = findFirst(root, el => el.getAttribute("br:action") === "pip")!
		const fsBtn = findFirst(root, el => el.getAttribute("br:action") === "fullscreen")!

		// Hovering Play mounts tooltip inside .br:video (fullscreen-safe, not document.body)
		playBtn.dispatchEvent({
			type: "pointerover",
			bubbles: true,
			clientX: 20,
			clientY: 20,
			pointerType: "mouse",
		})
		vi.advanceTimersByTime(450)
		expect(findTipInBody()).toBeUndefined()
		const playTip = findTipInRoot()!
		expect(playTip).toBeDefined()
		expect(playTip.textContent).toBe("Play (K)")
		expect(playTip.getAttribute(BrTooltip.Attributes.Target)).toBe("anchor")

		// Reactive Play -> Pause -> Replay
		await player.play()
		expect(findTipInRoot()!.textContent).toBe("Pause (K)")

		video.duration = 30
		video.dispatchEvent({ type: "durationchange" })
		video.paused = true
		video.ended = true
		video.dispatchEvent({ type: "ended" })
		expect(findTipInRoot()!.textContent).toBe("Replay (K)")
		playBtn.dispatchEvent({
			type: "pointerout",
			bubbles: true,
			pointerType: "mouse",
			relatedTarget: document.body,
		})

		// Timecode toggle tooltip
		timeBtn.focusVisible = true
		timeBtn.dispatchEvent({ type: "focusin", bubbles: true, target: timeBtn })
		expect(findTipInRoot()!.textContent).toBe("Show remaining time")
		timeBtn.dispatchEvent({ type: "click", bubbles: true })
		timeBtn.dispatchEvent({ type: "focusin", bubbles: true, target: timeBtn })
		expect(findTipInRoot()!.textContent).toBe("Show elapsed time")
		timeBtn.dispatchEvent({ type: "focusout", bubbles: true, relatedTarget: document.body })

		// Captions tooltip
		ccBtn.focusVisible = true
		ccBtn.dispatchEvent({ type: "focusin", bubbles: true, target: ccBtn })
		expect(findTipInRoot()!.textContent).toBe("Captions (C)")
		ccBtn.dispatchEvent({ type: "click", bubbles: true })
		ccBtn.dispatchEvent({ type: "focusin", bubbles: true, target: ccBtn })
		expect(findTipInRoot()!.textContent).toBe("Turn off captions (C)")
		ccBtn.dispatchEvent({ type: "focusout", bubbles: true, relatedTarget: document.body })

		// PiP & Fullscreen tooltips
		pipBtn.focusVisible = true
		pipBtn.dispatchEvent({ type: "focusin", bubbles: true, target: pipBtn })
		expect(findTipInRoot()!.textContent).toBe("Picture-in-Picture")
		await player.togglePip()
		expect(findTipInRoot()!.textContent).toBe("Exit Picture-in-Picture")
		pipBtn.dispatchEvent({ type: "focusout", bubbles: true, relatedTarget: document.body })

		fsBtn.focusVisible = true
		fsBtn.dispatchEvent({ type: "focusin", bubbles: true, target: fsBtn })
		expect(findTipInRoot()!.textContent).toBe("Fullscreen (F)")
		await player.toggleFullscreen()
		expect(findTipInRoot()!.textContent).toBe("Exit fullscreen (F)")
		fsBtn.dispatchEvent({ type: "focusout", bubbles: true, relatedTarget: document.body })

		// Volume & Settings tooltips are disabled while their own popover/menu is open
		volumeBtn.focusVisible = true
		volumeBtn.dispatchEvent({ type: "focusin", bubbles: true, target: volumeBtn })
		expect(findTipInRoot()!.textContent).toBe("Volume")
		volumeBtn.dispatchEvent({ type: "click", bubbles: true })
		const volPopover = findFirst(root, el => el.getAttribute("br:popover") === "volume")!
		expect(volPopover.popoverOpen).toBe(true)
		volumeBtn.dispatchEvent({ type: "focusin", bubbles: true, target: volumeBtn })
		expect(findTipInRoot()?.popoverOpen ?? false).toBe(false)

		// Mute button inside volume popover shows reactive Mute/Unmute tooltip without dismissing popover
		const muteBtn = findFirst(volPopover, el => el.getAttribute("br:action") === "mute")!
		muteBtn.focusVisible = true
		muteBtn.dispatchEvent({ type: "focusin", bubbles: true, target: muteBtn })
		expect(volPopover.popoverOpen).toBe(true)
		expect(findTipInRoot()!.textContent).toBe("Mute (M)")
		player.toggleMute()
		expect(findTipInRoot()!.textContent).toBe("Unmute (M)")
		volPopover.hidePopover()

		settingsBtn.focusVisible = true
		settingsBtn.dispatchEvent({ type: "focusin", bubbles: true, target: settingsBtn })
		expect(findTipInRoot()!.textContent).toBe("Settings")
		settingsBtn.dispatchEvent({ type: "click", bubbles: true })
		const settingsMenu = findFirst(root, el => el.classList.contains("br:menu"))!
		expect(settingsMenu.popoverOpen).toBe(true)
		settingsBtn.dispatchEvent({ type: "focusin", bubbles: true, target: settingsBtn })
		expect(findTipInRoot()?.popoverOpen ?? false).toBe(false)
		settingsMenu.hidePopover()

		// Auto-hiding HUD controls closes active control tooltip
		video.ended = false
		await player.play()
		playBtn.focusVisible = true
		playBtn.dispatchEvent({ type: "focusin", bubbles: true, target: playBtn })
		expect(findTipInRoot()?.popoverOpen).toBe(true)
		vi.advanceTimersByTime(2500)
		expect(root.getAttribute("br:controls")).toBe("hidden")
		expect(findTipInRoot()?.popoverOpen ?? false).toBe(false)

		// Removing BrVideo cleans up active tooltips
		root.dispatchEvent({ type: "pointermove", clientX: 50, clientY: 50 })
		playBtn.dispatchEvent({ type: "focusin", bubbles: true, target: playBtn })
		const activeTip = findTipInRoot()!
		expect(activeTip.popoverOpen).toBe(true)
		player.remove()
		expect(activeTip.removed).toBe(true)
	})
})
