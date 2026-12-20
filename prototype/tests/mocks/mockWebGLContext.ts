/**
 * Headless WebGL context mock stub for unit and integration testing.
 * Satisfies Three.js WebGLRenderer initialization requirements without GPU hardware.
 */

export interface MockWebGLOptions {
  width?: number;
  height?: number;
  failContext?: boolean;
}

export function createMockWebGLContext(options: MockWebGLOptions = {}): any {
  if (options.failContext) {
    return null;
  }

  const gl: any = {
    canvas: {
      width: options.width ?? 800,
      height: options.height ?? 600,
      clientWidth: options.width ?? 800,
      clientHeight: options.height ?? 600,
      style: {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    },
    drawingBufferWidth: options.width ?? 800,
    drawingBufferHeight: options.height ?? 600,
    
    // Extensions
    getExtension: (name: string) => {
      if (name === 'EXT_texture_filter_anisotropic') {
        return { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 16 };
      }
      if (name === 'WEBGL_depth_texture' || name === 'OES_texture_float') {
        return {};
      }
      return null;
    },
    
    // Parameters query
    getParameter: (param: number) => {
      switch (param) {
        case 0x0D33: return 4096; // MAX_TEXTURE_SIZE
        case 0x851C: return 8;    // MAX_CUBE_MAP_TEXTURE_SIZE
        case 0x8869: return 16;   // MAX_VERTEX_ATTRIBS
        case 0x8B4C: return 80;   // MAX_COMBINED_TEXTURE_IMAGE_UNITS
        case 0x8872: return 16;   // MAX_TEXTURE_IMAGE_UNITS
        case 0x8DFC: return 8;    // MAX_VERTEX_TEXTURE_IMAGE_UNITS
        case 0x84E8: return 4;    // MAX_RENDERBUFFER_SIZE
        case 0x8514: return 4;    // SUBPIXEL_BITS
        case 0x0B20: return 2;    // RED_BITS
        case 0x0B21: return 2;    // GREEN_BITS
        case 0x0B22: return 2;    // BLUE_BITS
        case 0x0B23: return 2;    // ALPHA_BITS
        case 0x0D57: return 24;   // DEPTH_BITS
        case 0x0D58: return 8;    // STENCIL_BITS
        case 0x1F00: return 'WebGL 2.0 (Mock Engine)'; // VENDOR
        case 0x1F01: return 'Software Rasterizer Mock'; // RENDERER
        case 0x1F02: return 'WebGL 2.0 Mock'; // VERSION
        case 0x8B8C: return 'WebGL GLSL ES 3.00 Mock'; // SHADING_LANGUAGE_VERSION
        default: return 0;
      }
    },

    // WebGL state and resource mocks
    createBuffer: () => ({ id: Math.random() }),
    bindBuffer: () => {},
    bufferData: () => {},
    bufferSubData: () => {},
    deleteBuffer: () => {},
    
    createShader: () => ({ id: Math.random() }),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    deleteShader: () => {},

    createProgram: () => ({ id: Math.random() }),
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    useProgram: () => {},
    deleteProgram: () => {},
    getAttribLocation: () => 0,
    getUniformLocation: () => ({ id: 1 }),
    enableVertexAttribArray: () => {},
    disableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},

    createTexture: () => ({ id: Math.random() }),
    bindTexture: () => {},
    texParameteri: () => {},
    texImage2D: () => {},
    deleteTexture: () => {},
    activeTexture: () => {},

    createFramebuffer: () => ({ id: Math.random() }),
    bindFramebuffer: () => {},
    deleteFramebuffer: () => {},
    checkFramebufferStatus: () => 0x8CD5, // FRAMEBUFFER_COMPLETE

    createRenderbuffer: () => ({ id: Math.random() }),
    bindRenderbuffer: () => {},
    deleteRenderbuffer: () => {},

    viewport: () => {},
    clearColor: () => {},
    clearDepth: () => {},
    clearStencil: () => {},
    clear: () => {},
    enable: () => {},
    disable: () => {},
    depthFunc: () => {},
    depthMask: () => {},
    blendFunc: () => {},
    blendFuncSeparate: () => {},
    blendEquation: () => {},
    cullFace: () => {},
    frontFace: () => {},
    pixelStorei: () => {},
    drawArrays: () => {},
    drawElements: () => {},
    flush: () => {},
    finish: () => {},
    isContextLost: () => false,
  };

  return gl;
}

export function setupGlobalCanvasMock(): void {
  if (typeof HTMLCanvasElement !== 'undefined') {
    HTMLCanvasElement.prototype.getContext = function(contextType: string, _options?: any): any {
      if (contextType === 'webgl' || contextType === 'webgl2' || contextType === 'experimental-webgl') {
        return createMockWebGLContext({
          width: this.width || 800,
          height: this.height || 600,
        });
      }
      if (contextType === '2d') {
        return {
          fillRect: () => {},
          clearRect: () => {},
          getImageData: () => ({ data: new Uint8Array(4) }),
          putImageData: () => {},
          createImageData: () => ({ data: new Uint8Array(4) }),
          setTransform: () => {},
          drawImage: () => {},
          save: () => {},
          fillText: () => {},
          restore: () => {},
          beginPath: () => {},
          moveTo: () => {},
          lineTo: () => {},
          closePath: () => {},
          stroke: () => {},
          fill: () => {},
        };
      }
      return null;
    } as any;
  }
}
