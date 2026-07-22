// 360 panorama setup for a div with id="viewer"
// Requires pannellum JS + CSS to be loaded on the page.

(() => {
	const panoramaUrl =
		"https://cdn.prod.website-files.com/68baff5ab98ec76a1a2ba034/6a503debd92df40da7eb5115_cb_vanilla-1.webp";
	const ballerLeaguePanoramaUrl =
		"https://cdn.prod.website-files.com/68baff5ab98ec76a1a2ba034/6a503deb05d201bc4e897fc6_cb_baller-league-1.webp";
	const yawStep = 12;
	const pitchStep = 8;
	const zoomStep = 8;
	const minPitch = -85;
	const maxPitch = 85;
	const minHfov = 50;
	const maxHfov = 120;
	const sceneFadeDurationMs = 160;
	const viewerBackgroundColor = "#000";
	const preserveViewOnSwitch = false;
	const syncViewBetweenPanos = true;

	// Fine-tune each pano's default position here.
	const sceneViewTuning = {
		vanilla: {
			yaw: 27,
			pitch: 10,
			hfov: 100,
			horizonPitch: 0,
			horizonRoll: -0.7
		},
		"baller-league": {
			yaw: -35,
			pitch: 10,
			hfov: 100,
			horizonPitch: 1,
			horizonRoll: -2.2
		}
	};

	function injectViewerStyles() {
		if (document.getElementById("pano-viewer-inline-styles")) {
			return;
		}

		const styleTag = document.createElement("style");
		styleTag.id = "pano-viewer-inline-styles";
		styleTag.textContent = [
			"#viewer { background: " + viewerBackgroundColor + " !important; }",
			"#viewer .pnlm-container, #viewer .pnlm-render-container { background: " + viewerBackgroundColor + " !important; background-image: none !important; }",
			"#viewer .pnlm-load-box, #viewer .pnlm-loading, #viewer .pnlm-lbox { display: none !important; }"
		].join("\n");

		document.head.appendChild(styleTag);
	}

	function clamp(value, min, max) {
		return Math.max(min, Math.min(max, value));
	}

	function addImagePreloadHint(url) {
		if (!url) {
			return;
		}

		if (document.head.querySelector('link[data-pano-preload="' + url + '"]')) {
			return;
		}

		const link = document.createElement("link");
		link.rel = "preload";
		link.as = "image";
		link.href = url;
		link.setAttribute("data-pano-preload", url);
		document.head.appendChild(link);
	}

	function preloadPanoImage(url) {
		if (!url) {
			return;
		}

		const img = new Image();
		img.decoding = "async";
		img.fetchPriority = "high";
		img.src = url;
	}

	function applyControlAction(viewer, action) {
		if (!viewer) {
			return;
		}

		const currentYaw = viewer.getYaw();
		const currentPitch = viewer.getPitch();
		const currentHfov = viewer.getHfov();

		switch (action) {
			case "left":
				viewer.setYaw(currentYaw - yawStep, 300);
				break;
			case "right":
				viewer.setYaw(currentYaw + yawStep, 300);
				break;
			case "up":
				viewer.setPitch(clamp(currentPitch + pitchStep, minPitch, maxPitch), 300);
				break;
			case "down":
				viewer.setPitch(clamp(currentPitch - pitchStep, minPitch, maxPitch), 300);
				break;
			case "zoom-in":
				viewer.setHfov(clamp(currentHfov - zoomStep, minHfov, maxHfov), 300);
				break;
			case "zoom-out":
				viewer.setHfov(clamp(currentHfov + zoomStep, minHfov, maxHfov), 300);
				break;
			default:
				break;
		}
	}

	function bindTourControls(viewer) {
		const controlButtons = document.querySelectorAll('.tour-nav_button[button]');

		if (!controlButtons.length) {
			return;
		}

		controlButtons.forEach((btn) => {
			const action = btn.getAttribute("button");

			if (!action) {
				return;
			}

			btn.addEventListener("click", (event) => {
				event.preventDefault();
				applyControlAction(viewer, action);
			});
		});
	}

	function switchScene(viewer, sceneId) {
		if (!viewer || typeof viewer.loadScene !== "function") {
			return;
		}

		const currentScene =
			typeof viewer.getScene === "function" ? viewer.getScene() : null;

		if (currentScene === sceneId) {
			return;
		}

		const tunedView = sceneViewTuning[sceneId] || {};
		const currentSceneTuning = currentScene ? sceneViewTuning[currentScene] : null;

		const basePitch = preserveViewOnSwitch
			? typeof viewer.getPitch === "function"
				? viewer.getPitch()
				: tunedView.pitch
			: tunedView.pitch;
		const baseYaw = preserveViewOnSwitch
			? typeof viewer.getYaw === "function"
				? viewer.getYaw()
				: tunedView.yaw
			: tunedView.yaw;
		const baseHfov = preserveViewOnSwitch
			? typeof viewer.getHfov === "function"
				? viewer.getHfov()
				: tunedView.hfov
			: tunedView.hfov;

		let targetPitch = basePitch;
		let targetYaw = baseYaw;
		let targetHfov = baseHfov;

		if (
			syncViewBetweenPanos &&
			currentScene &&
			currentSceneTuning &&
			tunedView &&
			typeof viewer.getYaw === "function" &&
			typeof viewer.getPitch === "function" &&
			typeof viewer.getHfov === "function"
		) {
			const liveYaw = viewer.getYaw();
			const livePitch = viewer.getPitch();
			const liveHfov = viewer.getHfov();

			const currentDefaultYaw = currentSceneTuning.yaw || 0;
			const currentDefaultPitch = currentSceneTuning.pitch || 0;
			const currentDefaultHfov = currentSceneTuning.hfov || 100;

			const targetDefaultYaw = tunedView.yaw || 0;
			const targetDefaultPitch = tunedView.pitch || 0;
			const targetDefaultHfov = tunedView.hfov || 100;

			targetYaw = liveYaw + (targetDefaultYaw - currentDefaultYaw);
			targetPitch = clamp(
				livePitch + (targetDefaultPitch - currentDefaultPitch),
				minPitch,
				maxPitch
			);
			targetHfov = clamp(
				liveHfov + (targetDefaultHfov - currentDefaultHfov),
				minHfov,
				maxHfov
			);
		}

		viewer.loadScene(sceneId, targetPitch, targetYaw, targetHfov);
	}

	function bindPanoSwitches(viewer, container) {
		const ballerLeagueSwitch = document.querySelector(
			'[pano-switch="baller-league"]'
		);

		if (!ballerLeagueSwitch) {
			return;
		}

		ballerLeagueSwitch.addEventListener("click", (event) => {
			event.preventDefault();

			const isToggled = ballerLeagueSwitch.classList.toggle("toggled");
			switchScene(viewer, isToggled ? "baller-league" : "vanilla");
		});
	}

	function initPanorama() {
		const container = document.getElementById("viewer");

		if (!container) {
			console.error('Panorama container #viewer was not found.');
			return;
		}

		if (typeof window.pannellum === "undefined") {
			console.error(
				"Pannellum is not loaded. Include its JS/CSS before demo1.js."
			);
			return;
		}

		injectViewerStyles();
		addImagePreloadHint(panoramaUrl);
		addImagePreloadHint(ballerLeaguePanoramaUrl);
		preloadPanoImage(panoramaUrl);
		preloadPanoImage(ballerLeaguePanoramaUrl);

		const viewer = window.pannellum.viewer("viewer", {
			default: {
				firstScene: "vanilla",
				sceneFadeDuration: sceneFadeDurationMs
			},
			scenes: {
				vanilla: {
					type: "equirectangular",
					panorama: panoramaUrl,
					hfov: sceneViewTuning.vanilla.hfov,
					yaw: sceneViewTuning.vanilla.yaw,
					pitch: sceneViewTuning.vanilla.pitch,
					horizonPitch: sceneViewTuning.vanilla.horizonPitch,
					horizonRoll: sceneViewTuning.vanilla.horizonRoll,
					minHfov,
					maxHfov
				},
				"baller-league": {
					type: "equirectangular",
					panorama: ballerLeaguePanoramaUrl,
					hfov: sceneViewTuning["baller-league"].hfov,
					yaw: sceneViewTuning["baller-league"].yaw,
					pitch: sceneViewTuning["baller-league"].pitch,
					horizonPitch: sceneViewTuning["baller-league"].horizonPitch,
					horizonRoll: sceneViewTuning["baller-league"].horizonRoll,
					minHfov,
					maxHfov
				}
			},
			autoLoad: true,
			showControls: true,
			mouseZoom: true,
			draggable: true,
			friction: 0.15
		});

		bindTourControls(viewer);
		bindPanoSwitches(viewer, container);
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", initPanorama);
	} else {
		initPanorama();
	}
})();
