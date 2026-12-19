import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Rotate3D, RotateCcw, Download } from "lucide-react";
import { binary } from "./mesh.mjs";
export function saveModel(pos, scale, name) {
  const url = URL.createObjectURL(
    new Blob([binary(pos.map((n) => (n * scale) / 100))], {
      type: "model/stl",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".stl";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export default function Viewer({ mesh, color, scale = 100, name }) {
  const holder = useRef(),
    view = useRef();
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const node = holder.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(34, 1, 0.01, 1000);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    node.appendChild(renderer.domElement);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(mesh.pos.slice(), 3),
    );
    geo.computeVertexNormals();
    geo.rotateX(-Math.PI / 2);
    geo.center();
    geo.computeBoundingSphere();
    const obj = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color,
        side: THREE.DoubleSide,
        roughness: 0.69,
      }),
    );
    obj.scale.setScalar(1 / geo.boundingSphere.radius);
    const light = new THREE.DirectionalLight(0xfffafa, 2.3);
    light.position.set(4, 5, 5);
    const rim = new THREE.DirectionalLight(0xe3ecff, 2.2);
    rim.position.set(-3, 4, -4);
    scene.add(
      obj,
      light,
      rim,
      new THREE.HemisphereLight(0xfffaff, 0xdadaef, 1.6),
    );
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 1.8;
    controls.maxDistance = 8;
    const draw = () => renderer.render(scene, camera);
    const reset = () => {
      camera.position.set(1.85, 1.68, 3.25);
      controls.update();
      draw();
    };
    controls.addEventListener("change", draw);
    const resize = new ResizeObserver(() => {
      if (!node.clientWidth) return;
      renderer.setSize(node.clientWidth, node.clientHeight);
      camera.aspect = node.clientWidth / node.clientHeight;
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(node);
    view.current = { reset, obj, draw };
    reset();
    return () => {
      resize.disconnect();
      controls.dispose();
      renderer.dispose();
      geo.dispose();
      obj.material.dispose();
      renderer.domElement.remove();
      view.current = null;
    };
  }, [mesh]);
  useEffect(() => {
    if (view.current) {
      view.current.obj.material.color.set(color);
      view.current.draw();
    }
  }, [color]);
  return (
    <div className="viewer">
      <div className="render" ref={holder} />
      {fallback ? (
        <p>תצוגת WebGL לא זמינה. אפשר להוריד את הקובץ לבדיקה.</p>
      ) : (
        <>
          <span>
            <Rotate3D size={19} /> גררו לסיבוב
          </span>
          <button
            className="round"
            aria-label="איפוס תצוגה"
            onClick={() => view.current?.reset()}
          >
            <RotateCcw />
          </button>
        </>
      )}
      <button
        className="round download"
        aria-label="הורדת STL במידה שנבחרה"
        title="הורדת STL במידה שנבחרה"
        onClick={() => saveModel(mesh.pos, scale, name)}
      >
        <Download />
      </button>
    </div>
  );
}
