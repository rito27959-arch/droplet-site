// L'essai « mode avion » : un vrai message, d'un téléphone à l'autre, par le
// son (bibliothèque ggwave, licence MIT). Rien ne passe par le réseau : la
// page est déjà chargée, l'émission et l'écoute se font dans le navigateur.

type GG = any;

let usine: Promise<GG> | null = null;
function charger(): Promise<GG> {
  usine ??= import('ggwave').then((m: any) => (m.default ?? m)());
  return usine;
}

function convertir<T extends ArrayBufferView>(src: ArrayBufferView, Type: { new (b: ArrayBuffer): T }): T {
  const tampon = new ArrayBuffer(src.byteLength);
  new (src.constructor as any)(tampon).set(src);
  return new Type(tampon);
}

export function brancherEssai(racine: HTMLElement) {
  const champ = racine.querySelector<HTMLInputElement>('[data-champ]')!;
  const envoyer = racine.querySelector<HTMLButtonElement>('[data-envoyer]')!;
  const ecouter = racine.querySelector<HTMLButtonElement>('[data-ecouter]')!;
  const etat = racine.querySelector<HTMLElement>('[data-etat]')!;
  const recu = racine.querySelector<HTMLElement>('[data-recu]')!;
  const recuTexte = racine.querySelector<HTMLElement>('[data-recu-texte]')!;
  const onde = racine.querySelector<HTMLCanvasElement>('[data-onde]')!;
  const d = racine.dataset;

  if (!('AudioContext' in window) || !navigator.mediaDevices?.getUserMedia) {
    etat.textContent = d.impossible ?? '';
    envoyer.disabled = ecouter.disabled = true;
    return;
  }

  let ctx: AudioContext | null = null;
  let gg: GG = null;
  let instance = 0;
  let flux: MediaStream | null = null;
  let noeud: ScriptProcessorNode | null = null;
  let analyse: AnalyserNode | null = null;

  const preparer = async () => {
    ctx ??= new AudioContext({ sampleRate: 48000 });
    if (ctx.state === 'suspended') await ctx.resume();
    if (!gg) {
      gg = await charger();
      const p = gg.getDefaultParameters();
      p.sampleRateInp = ctx.sampleRate;
      p.sampleRateOut = ctx.sampleRate;
      instance = gg.init(p);
    }
    if (!analyse) {
      analyse = ctx.createAnalyser();
      analyse.fftSize = 1024;
      dessiner();
    }
  };

  // L'onde, dessinée en direct : ce qui sort du haut-parleur ou entre au micro.
  const dessiner = () => {
    const x = onde.getContext('2d')!;
    const donnees = new Uint8Array(512);
    const boucle = () => {
      requestAnimationFrame(boucle);
      const l = (onde.width = onde.clientWidth * 2);
      const h = (onde.height = onde.clientHeight * 2);
      analyse!.getByteTimeDomainData(donnees);
      x.clearRect(0, 0, l, h);
      x.lineWidth = 3;
      x.strokeStyle = '#6fd3ff';
      x.shadowColor = '#6fd3ff';
      x.shadowBlur = 16;
      x.beginPath();
      for (let i = 0; i < donnees.length; i++) {
        const px = (i / (donnees.length - 1)) * l;
        const py = (donnees[i] / 255) * h;
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    };
    boucle();
  };

  envoyer.addEventListener('click', async () => {
    const texte = champ.value.trim().slice(0, 120);
    if (!texte) return;
    envoyer.disabled = true;
    try {
      await preparer();
      const forme = gg.encode(instance, texte, gg.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST, 10);
      const echantillons = convertir(forme, Float32Array);
      const tampon = ctx!.createBuffer(1, echantillons.length, ctx!.sampleRate);
      tampon.getChannelData(0).set(echantillons);
      const source = ctx!.createBufferSource();
      source.buffer = tampon;
      source.connect(analyse!);
      source.connect(ctx!.destination);
      etat.textContent = d.envoi ?? '';
      racine.classList.add('emet');
      source.onended = () => {
        racine.classList.remove('emet');
        etat.textContent = '';
        envoyer.disabled = false;
      };
      source.start(0);
    } catch {
      etat.textContent = d.impossible ?? '';
      envoyer.disabled = false;
    }
  });

  const arreterEcoute = () => {
    noeud?.disconnect();
    flux?.getTracks().forEach((p) => p.stop());
    noeud = null;
    flux = null;
    racine.classList.remove('ecoute');
    ecouter.textContent = d.ecouter ?? '';
    ecouter.setAttribute('aria-pressed', 'false');
    etat.textContent = '';
  };

  ecouter.addEventListener('click', async () => {
    if (noeud) return arreterEcoute();
    try {
      await preparer();
      flux = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, autoGainControl: false, noiseSuppression: false },
      });
    } catch {
      etat.textContent = d.micro ?? '';
      return;
    }
    const entree = ctx!.createMediaStreamSource(flux);
    noeud = ctx!.createScriptProcessor(1024, 1, 1);
    noeud.onaudioprocess = (e) => {
      const brut = e.inputBuffer.getChannelData(0);
      const res = gg.decode(instance, convertir(new Float32Array(brut), Int8Array));
      if (res && res.length > 0) {
        recuTexte.textContent = new TextDecoder('utf-8').decode(res);
        recu.hidden = false;
        recu.classList.remove('arrive');
        void recu.offsetWidth;
        recu.classList.add('arrive');
        navigator.vibrate?.([20, 40, 60]);
      }
    };
    entree.connect(noeud);
    entree.connect(analyse!);
    // Le nœud doit être relié à la sortie pour tourner ; on coupe le volume.
    const muet = ctx!.createGain();
    muet.gain.value = 0;
    noeud.connect(muet);
    muet.connect(ctx!.destination);
    racine.classList.add('ecoute');
    ecouter.textContent = d.arreter ?? '';
    ecouter.setAttribute('aria-pressed', 'true');
    etat.textContent = d.ecoute ?? '';
  });
}
