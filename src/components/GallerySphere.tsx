import { useEffect, useRef } from "react";

type GalleryImage = {
  image: HTMLImageElement;
  filename: string;
  x: number;
  y: number;
  z: number;
  size: number;
  appearedAt: number;
  hoverAmount: number;
  loaded: boolean;
};

type GalleryEntry = {
  url: string;
  filename: string;
};

const IMAGE_COUNT = 50;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function pickRandom<T>(items: T[], count: number) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const replacement = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[replacement]] = [shuffled[replacement], shuffled[index]];
  }
  return shuffled.slice(0, count);
}

function shuffledRanks(count: number) {
  return pickRandom(Array.from({ length: count }, (_, index) => index), count);
}

export default function GallerySphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let frame = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let radius = Math.min(width, height) * 0.45;
    let rotationX = -0.12;
    let rotationY = 0.2;
    let velocityX = 0;
    let velocityY = 0;
    let cameraRatio = 2.6;
    let targetCameraRatio = cameraRatio;
    let cameraVelocity = 0;
    let dragging = false;
    let previousPointer: { x: number; y: number } | undefined;
    let pointer = { x: -1, y: -1 };
    let hoveredImage: GalleryImage | undefined;
    const images: GalleryImage[] = [];
    const radialRanks = shuffledRanks(IMAGE_COUNT);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      radius = Math.min(width, height) * 0.45;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const addImage = ({ url, filename }: GalleryEntry, index: number) => {
      // The browser tends to resolve early requests first. A coprime stride makes
      // those first visible images span the sphere instead of one contiguous band.
      const placementIndex = (index * 29) % IMAGE_COUNT;
      const ratio = (placementIndex + Math.random()) / IMAGE_COUNT;
      const latitude = Math.acos(1 - 2 * ratio);
      const longitude = GOLDEN_ANGLE * placementIndex;
      const jitter = () => (Math.random() - 0.5) * 0.12;
      const variedLatitude = latitude + jitter();
      const variedLongitude = longitude + jitter();
      const distance = Math.cbrt((radialRanks[placementIndex] + Math.random()) / IMAGE_COUNT);
      const image = new Image();
      image.decoding = "async";
      const item: GalleryImage = {
        image,
        filename,
        x: distance * Math.sin(variedLatitude) * Math.cos(variedLongitude),
        y: distance * Math.cos(variedLatitude),
        z: distance * Math.sin(variedLatitude) * Math.sin(variedLongitude),
        size: (0.13 + Math.random() * 0.035) * 1.2,
        appearedAt: 0,
        hoverAmount: 0,
        loaded: false,
      };
      images.push(item);
      image.onload = () => {
        item.loaded = true;
        item.appearedAt = performance.now();
      };
      image.src = url;
    };

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      previousPointer = { x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      if (!dragging || !previousPointer) return;
      const changeX = event.clientX - previousPointer.x;
      const changeY = event.clientY - previousPointer.y;
      velocityY = changeX * 0.008;
      velocityX = changeY * 0.008;
      rotationY += velocityY;
      rotationX += velocityX;
      previousPointer = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      dragging = false;
      previousPointer = undefined;
      canvas.releasePointerCapture(event.pointerId);
    };

    const onPointerLeave = () => {
      pointer = { x: -1, y: -1 };
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      targetCameraRatio = Math.min(5, Math.max(1.08, targetCameraRatio + event.deltaY * unit * 0.0015));
    };

    const draw = (now: number) => {
      velocityX *= dragging ? 0.7 : 0.94;
      velocityY *= dragging ? 0.7 : 0.94;
      if (!dragging) {
        rotationX += velocityX;
        rotationY += velocityY;
      }
      cameraVelocity += (targetCameraRatio - cameraRatio) * 0.1;
      cameraVelocity *= 0.76;
      cameraRatio += cameraVelocity;
      context.clearRect(0, 0, width, height);

      const cosineX = Math.cos(rotationX);
      const sineX = Math.sin(rotationX);
      const cosineY = Math.cos(rotationY);
      const sineY = Math.sin(rotationY);
      const cameraDistance = radius * cameraRatio;

      const projected = images.map((item) => {
        const xAfterY = item.x * cosineY + item.z * sineY;
        const zAfterY = -item.x * sineY + item.z * cosineY;
        const yAfterX = item.y * cosineX - zAfterY * sineX;
        const z = item.y * sineX + zAfterY * cosineX;
        const depth = z * radius;
        const scale = cameraDistance / (cameraDistance - depth);
        return { item, x: xAfterY * radius, y: yAfterX * radius, z: depth, scale };
      }).sort((first, second) => first.z - second.z);

      const projectedCenter = projected.reduce(
        (center, point) => ({
          x: center.x + point.x * point.scale,
          y: center.y + point.y * point.scale,
        }),
        { x: 0, y: 0 },
      );
      const centerOffsetX = projected.length ? projectedCenter.x / projected.length : 0;
      const centerOffsetY = projected.length ? projectedCenter.y / projected.length : 0;

      let nextHoveredImage: GalleryImage | undefined;
      let hoveredBounds: { x: number; y: number; width: number; height: number } | undefined;
      for (const point of projected) {
        if (!point.item.loaded) continue;
        const aspectRatio = point.item.image.naturalWidth / point.item.image.naturalHeight;
        const longestSide = radius * point.item.size * point.scale;
        const imageWidth = aspectRatio >= 1 ? longestSide : longestSide * aspectRatio;
        const imageHeight = aspectRatio >= 1 ? longestSide / aspectRatio : longestSide;
        const imageX = width / 2 + point.x * point.scale - centerOffsetX - imageWidth / 2;
        const imageY = height / 2 + point.y * point.scale - centerOffsetY - imageHeight / 2;
        if (pointer.x >= imageX && pointer.x <= imageX + imageWidth && pointer.y >= imageY && pointer.y <= imageY + imageHeight) {
          nextHoveredImage = point.item;
          hoveredBounds = { x: imageX, y: imageY, width: imageWidth, height: imageHeight };
        }
      }

      hoveredImage = nextHoveredImage;
      for (const point of projected) {
        if (!point.item.loaded) continue;
        const aspectRatio = point.item.image.naturalWidth / point.item.image.naturalHeight;
        const longestSide = radius * point.item.size * point.scale;
        const imageWidth = aspectRatio >= 1 ? longestSide : longestSide * aspectRatio;
        const imageHeight = aspectRatio >= 1 ? longestSide / aspectRatio : longestSide;
        const imageX = width / 2 + point.x * point.scale - centerOffsetX - imageWidth / 2;
        const imageY = height / 2 + point.y * point.scale - centerOffsetY - imageHeight / 2;
        const depthOpacity = 0.2 + ((point.z + radius) / (radius * 2)) * 0.8;
        const fadeIn = Math.min((now - point.item.appearedAt) / 350, 1);
        point.item.hoverAmount += ((point.item === hoveredImage ? 1 : 0) - point.item.hoverAmount) * 0.18;
        context.globalAlpha = 1;
        context.fillStyle = "#0c0a09";
        context.fillRect(imageX, imageY, imageWidth, imageHeight);
        context.globalAlpha = depthOpacity * fadeIn;
        context.drawImage(point.item.image, imageX, imageY, imageWidth, imageHeight);
        if (point.item.hoverAmount > 0.01) {
          context.globalAlpha = point.item.hoverAmount;
          context.fillStyle = "white";
          context.fillRect(imageX, imageY, imageWidth, imageHeight);
        }
      }
      context.globalAlpha = 1;
      const label = labelRef.current;
      if (label && hoveredImage && hoveredBounds) {
        label.textContent = hoveredImage.filename;
        label.style.transform = `translate(${hoveredBounds.x}px, ${hoveredBounds.y}px)`;
        label.style.width = `${hoveredBounds.width}px`;
        label.style.height = `${hoveredBounds.height}px`;
        label.style.fontSize = `${Math.max(3, 8 * Math.min(1, Math.min(hoveredBounds.width, hoveredBounds.height) / 72))}pt`;
        label.style.opacity = `${hoveredImage.hoverAmount}`;
      } else if (label) {
        label.style.opacity = "0";
      }
      frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    fetch("/gallery-manifest.json")
      .then((response) => response.json() as Promise<GalleryEntry[]>)
      .then((entries) => pickRandom(entries, Math.min(IMAGE_COUNT, entries.length)).forEach(addImage));

    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  return <>
    <canvas ref={canvasRef} className="fixed inset-0 touch-none" aria-label="Interactive image sphere" />
    <div ref={labelRef} className="pointer-events-none fixed top-0 left-0 z-10 flex items-center justify-center break-keep text-center font-mono text-stone-900" />
  </>;
}
