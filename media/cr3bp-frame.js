// the animated diagram of the circular restricted three-body problem (CR3BP) and its rotating
// frame, drawn as inline SVG in a div.cr3bp-frame, with its labels as span.label[data-lab] typeset by
// MathJax. load this file after theme/beeson.js. the stage of the diagram is set by the shown
// fragment of its slide with data-cr3bp-stage and the highest index, i.e. inertial without such a
// fragment, then units, rotating, body, and mark, at which the third body turns violet. from units
// on, the rotating axes x and y are drawn and turn with the two masses, and they come to rest with
// them as the view turns into the rotating frame. before the stage equilibria, the diagram may be drawn
// at the larger mass ratio of data-mu-before, which moves the primary off the barycenter, and the mass
// ratio of data-mu is reached as the view zooms out. the stages equilibria, triangular, integral, and
// hill follow in the rotating frame, with the view zoomed out to ZOOM so that L2 and Hill's region fit,
// and add the collinear libration points, the triangular ones, and Hill's region. at integral, the
// boundaries of the forbidden region are traced around. at hill, its hatching fades in while the realm
// of the Earth and the Moon is painted in as a disk grown from the barycenter, as the iris of a plot
// region. these are drawn at the Earth-Moon mass ratio only. at the stage manifolds, the view zooms
// in on the L1 Lyapunov orbit as the orbit is traced, with the Earth and the Moon at their true sizes, and zooms out as its stable and unstable
// manifolds depart, which are drawn on a canvas in the manner of a backdrop of the theme from
// figures/cr3bp-manifolds.js. the diagram is animated within a stage and between stages while its
// slide is shown. it is drawn still in the print view, under ?still, and under
// reduced motion, with the primary and the secondary at 30 degrees from the X axis.
//
// a diagram with data-stage starts at this stage, without a fragment. the stages forced, elliptic, and
// bicircular follow the stage manifolds on a later slide, without the manifolds. at forced, Hill's
// region is the one of the CR3BP. at elliptic and bicircular, a term is added to H, that of the
// elliptic restricted three-body problem (ER3BP) or of the bicircular restricted four-body problem
// (BCR4BP), and the instantaneous Hill's region is contoured at each frame, with its boundary in the
// dark yellow --yellow of media/talk.css over the boundaries of the CR3BP. the term of the Sun is drawn at
// SUN.drawn times its strength, so that its change of the region is seen. at elliptic, a dial shows
// the primary and the secondary on ellipses about their barycenter, with the true anomaly theta, and
// the ellipses grow from circles as the forcing grows. at bicircular, an arrow points to the Sun, and
// a dial at the same place shows the Sun on its circle about the barycenter, with its angle theta_S
// from the x axis, and the Sun grows from a point as the forcing grows. under the dials, a
// span.label[data-lab="drawn-e"] is shown at elliptic and a span.label[data-lab="drawn"] at
// bicircular, each a note on a forcing that is drawn stronger than it is. the time of a forced model runs at the rate of the primaries
// for FAST.after turns of its forcing, and then faster. the L1 Lyapunov orbit is drawn in the
// color of the text, --text of theme/beeson.css. a diagram shown after one of the slide before starts at the opacities of
// the diagram before and fades to its own, except that what it does not show is hidden at once and its
// manifolds are shown at once.
//
// the primary and the secondary turn about the barycenter at the angle phi, which equals t in the
// units of the slide. the view is turned by the angle psi, hence the masses and the rotating axes
// are drawn at phi - psi and the inertial axes at -psi. psi is 0 in the inertial stages and phi minus a whole number of
// turns in the rotating stages. between the two, psi follows a cubic Hermite curve, which keeps the
// rate of turn of the view continuous.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const TAU = 2 * Math.PI;
  const STAGES = { units: 1, rotating: 2, body: 3, mark: 4, equilibria: 5, triangular: 6, integral: 7, hill: 8, manifolds: 9, forced: 10, elliptic: 11, bicircular: 12 };
  // the zoom of the view from the stage equilibria on, and the time constant of the zoom, in s
  const ZOOM = 0.75;
  const ZOOM_TIME = 0.25;
  // the zoom of the view into the L1 Lyapunov orbit at the stage manifolds, relative to ZOOM, and the
  // point of the rotating frame then brought to the middle of the zone
  const FOCUS_ZOOM = 4;
  const FOCUS = [0.9, 0];
  // the timeline of the stage manifolds, in s from its fragment. the view zooms in over FOCUS_IN, the
  // orbit is traced from ORBIT_AT over ORBIT_SECONDS, and its manifolds then depart at RATE s per unit
  // of time. the view zooms out over FOCUS_OUT from OUT_AT, while the manifolds are departing
  const FOCUS_IN = 1.2, ORBIT_AT = 0.8, ORBIT_SECONDS = 3, OUT_AT = 5.4, FOCUS_OUT = 2;
  const RATE = 1.4;
  // as the trajectories of the Beeson logo in brand/transfer.js, a manifold is drawn at an opacity and a
  // weight, i.e. a width in line widths, below those of the orbit, and from fade units of time after it
  // leaves the orbit, its opacity falls to zero at its end as the square of the time left, in bands. the
  // tip of the orbit is marked while it is traced by a dot of radius ORBIT.dot in line widths, which
  // fades out over DOT_FADE units of time as the manifolds depart
  const MANIFOLD = { alpha: 0.35, weight: 0.5, fade: 4.5 };
  const ORBIT = { alpha: 0.8, weight: 1.8, dot: 2.6 };
  const FADE_BANDS = 12, DOT_FADE = 0.3;
  // the staging of Hill's region, in s from the fragment of each stage. at integral, the boundaries are
  // traced over TRACE. at hill, the hatching fades in and the realm is painted in by a disk from the
  // barycenter, both over IRIS, while the radius of the disk grows to IRIS_RADIUS, beyond the realm
  const TRACE = 1.4, IRIS = 1.6, IRIS_RADIUS = 1.35;
  // the true radii of the Earth and the Moon, nondimensional, at which they are drawn when zoomed in
  const TRUE_R1 = 6371 / 384400, TRUE_R2 = 1737.4 / 384400;
  // the shortest duration of the turn of the view into the rotating frame and back, in s, and the
  // largest mean rate of the turn, in rad/s, beyond which the turn is lengthened
  const TURN = 1.5;
  const TURN_RATE = 1.5;
  // the time constant of a fade, in s, so that a fade settles in about 400 ms, as a fragment does
  const FADE = 0.13;
  const STILL_ANGLE = Math.PI / 6;
  // the scale, in px per unit of length, and the barycenter as a fraction of the size of the zone
  const SCALE = 250;
  const CENTER = [0.5, 0.52];
  // the half length of an axis, and the radii of the primary, the secondary, and the third body,
  // nondimensional
  const AXIS = 1.15;
  const R1 = 0.054, R2 = 0.03, RB = 0.026;
  // the rest point of the third body in the rotating frame, the half widths of its loop, and the
  // period of the loop in s
  const BODY = { x: 0.38, y: 0.6, ax: 0.05, ay: 0.035, period: 12 };
  // the opacity of each group of the drawing at each of the thirteen stages. the inertial axes, the
  // circles of the masses, and the coordinates make way for the structures from equilibria on
  const OPACITY = {
    inertial: [1, 1, 0.3, 0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0],
    paths: [1, 1, 0.5, 0.5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0],
    rotating: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    coords: [0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    body: [0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
    equilibria: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    triangular: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
    hill: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1],
    manifolds: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    anomaly: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
    sun: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  };
  // the place of the label of each libration point, nondimensional, clear of the axes and the orbit
  const L_LABELS = [[0.78, -0.14], [1.25, -0.13], [-1.0, 0.14], [0.61, 0.9], [0.61, -0.9]];
  // the spacing of the hatching of the forbidden region, nondimensional
  const HATCH = 0.09;
  // the forcing of the richer models, in the units of the CR3BP. the eccentricity of the orbit of the
  // Moon, and the mass of the Sun, its distance from the barycenter, and its angular rate in the
  // rotating frame. the term of the Sun is drawn at SUN.drawn times its strength. at 3, the neck at L1
  // stays open at every angle of the Sun, as at the true strength, and from 5 on it would close
  const ECCENTRICITY = 0.0549;
  const SUN = { mass: 328900.54, distance: 388.81, rate: -0.9252, drawn: 3 };
  // the time constant with which a forcing is turned on and off, in s
  const FORCE_TIME = 0.35;
  // the time of a forced model runs at the rate of the primaries for the first FAST.after turns of its
  // forcing, and it then speeds up to FAST.speed times this rate over FAST.over turns
  const FAST = { after: 3, over: 1, speed: 3 };
  // the true anomaly and the angle of the Sun at which a forcing starts, where it leaves the region of
  // the CR3BP nearly unchanged, and the ones of a still, where the necks at L1 and L2 are open
  const START = { f: 1.5 * Math.PI, sun: 0.955 };
  const STILL = { f: (2 * Math.PI) / 3, sun: Math.PI / 9 };
  // the true anomaly and the angle of the Sun at which a forcing grows in a diagram with data-ramp,
  // i.e. the phases at which the stroboscopic maps of continuation-map.js are taken
  const RAMP_START = { f: 0, sun: Math.PI };
  // the instantaneous Hill's region is contoured on a grid of CELLS by CELLS cells over the square of
  // half width EXTENT about the barycenter
  const CELLS = 240, EXTENT = 1.5;
  // the dial of the true anomaly: its barycenter in the rotating frame without data-dial, the
  // semimajor axis of the relative orbit, the mass ratio and the eccentricity at which it is drawn,
  // both far above those of the Earth and the Moon so that two ellipses are seen, the radius of the arc
  // of the angle, and the place of its label from the barycenter. the dial of the angle of the Sun is
  // drawn at the same place and scale: the center of the circle of the Sun from the barycenter of the
  // first dial, so that the two dials span about the same box, the radius of the circle, the places of
  // the primary and the secondary on the x axis, the radius of the arc of the angle, and the distance
  // from the circle to the note under it. the bodies of both dials are drawn at the sizes of the
  // diagram, and the Sun at the radius SUN_R. the arrow to the Sun: the radii of its tail and its tip
  const DIAL = { x: 1.2, y: -1.62, a: 0.62, mu: 0.3, e: 0.5, arc: 0.13, label: [0.3, 0.42] };
  const SUN_DIAL = { x: -0.19, r: 0.38, m1: -0.05, m2: 0.13, arc: 0.22, note: 0.1 };
  const SUN_R = 0.075;
  const SUNWARD = [1.36, 1.6];

  // the structures of the stages equilibria and hill, written by figures/cr3bp-structures.py: the
  // libration points L1 to L5 of the Earth-Moon CR3BP, and the boundaries of Hill's region at a Jacobi
  // constant C just above C2, as in the patched spatiography of Rosengren et al. the inner ring bounds
  // the realm of the Earth and the Moon, and the forbidden region lies between the two rings. in the
  // rotating frame, nondimensional
  const STRUCTURES = {"mu":0.01215,"C":3.17236,"L":[[0.8369,0],[1.1557,0],[-1.0051,0],[0.4879,0.866],[0.4879,-0.866]],"rings":["M1.151 -0.000 1.149 0.008 1.145 0.015 1.141 0.022 1.137 0.028 1.132 0.035 1.127 0.041 1.122 0.047 1.117 0.053 1.111 0.059 1.105 0.064 1.099 0.070 1.093 0.075 1.087 0.079 1.080 0.084 1.073 0.088 1.066 0.092 1.059 0.095 1.051 0.098 1.044 0.101 1.036 0.104 1.029 0.106 1.021 0.107 1.013 0.109 1.005 0.110 0.997 0.110 0.989 0.110 0.981 0.110 0.973 0.109 0.965 0.108 0.957 0.107 0.949 0.105 0.942 0.103 0.934 0.100 0.927 0.098 0.919 0.095 0.912 0.091 0.905 0.088 0.898 0.084 0.891 0.080 0.884 0.076 0.877 0.072 0.869 0.069 0.862 0.066 0.854 0.063 0.847 0.063 0.839 0.065 0.832 0.069 0.826 0.074 0.821 0.080 0.816 0.087 0.812 0.093 0.808 0.100 0.804 0.107 0.800 0.114 0.797 0.122 0.793 0.129 0.790 0.136 0.786 0.143 0.783 0.151 0.780 0.158 0.777 0.165 0.774 0.173 0.770 0.180 0.767 0.187 0.764 0.195 0.761 0.202 0.758 0.209 0.755 0.217 0.751 0.224 0.748 0.231 0.745 0.239 0.741 0.246 0.738 0.253 0.735 0.260 0.731 0.268 0.728 0.275 0.724 0.282 0.721 0.289 0.717 0.296 0.714 0.304 0.710 0.311 0.706 0.318 0.702 0.325 0.698 0.332 0.695 0.339 0.691 0.346 0.687 0.353 0.683 0.360 0.678 0.366 0.674 0.373 0.670 0.380 0.666 0.387 0.662 0.394 0.657 0.400 0.653 0.407 0.648 0.413 0.644 0.420 0.639 0.427 0.634 0.433 0.630 0.440 0.625 0.446 0.620 0.452 0.615 0.459 0.610 0.465 0.605 0.471 0.600 0.477 0.595 0.484 0.590 0.490 0.585 0.496 0.579 0.502 0.574 0.508 0.569 0.514 0.563 0.519 0.558 0.525 0.552 0.531 0.546 0.537 0.541 0.542 0.535 0.548 0.529 0.553 0.523 0.559 0.517 0.564 0.511 0.570 0.505 0.575 0.499 0.580 0.493 0.585 0.487 0.590 0.481 0.595 0.475 0.600 0.468 0.605 0.462 0.610 0.456 0.615 0.449 0.620 0.443 0.625 0.436 0.629 0.430 0.634 0.423 0.638 0.416 0.643 0.410 0.647 0.403 0.651 0.396 0.656 0.389 0.660 0.382 0.664 0.376 0.668 0.369 0.672 0.362 0.676 0.355 0.679 0.348 0.683 0.340 0.687 0.333 0.690 0.326 0.694 0.319 0.697 0.312 0.701 0.304 0.704 0.297 0.707 0.290 0.711 0.282 0.714 0.275 0.717 0.267 0.720 0.260 0.722 0.252 0.725 0.245 0.728 0.237 0.731 0.230 0.733 0.222 0.736 0.215 0.738 0.207 0.740 0.199 0.743 0.192 0.745 0.184 0.747 0.176 0.749 0.168 0.751 0.161 0.753 0.153 0.755 0.145 0.756 0.137 0.758 0.129 0.759 0.121 0.761 0.114 0.762 0.106 0.764 0.098 0.765 0.090 0.766 0.082 0.767 0.074 0.768 0.066 0.769 0.058 0.770 0.050 0.770 0.042 0.771 0.034 0.772 0.026 0.772 0.018 0.772 0.010 0.773 0.002 0.773 -0.006 0.773 -0.014 0.773 -0.022 0.773 -0.030 0.773 -0.038 0.773 -0.046 0.773 -0.054 0.772 -0.062 0.772 -0.070 0.772 -0.078 0.771 -0.086 0.770 -0.094 0.770 -0.102 0.769 -0.110 0.768 -0.118 0.767 -0.126 0.766 -0.133 0.765 -0.141 0.763 -0.149 0.762 -0.157 0.761 -0.165 0.759 -0.173 0.758 -0.181 0.756 -0.188 0.754 -0.196 0.753 -0.204 0.751 -0.212 0.749 -0.220 0.747 -0.227 0.745 -0.235 0.742 -0.243 0.740 -0.250 0.738 -0.258 0.735 -0.265 0.733 -0.273 0.730 -0.281 0.728 -0.288 0.725 -0.296 0.722 -0.303 0.719 -0.310 0.716 -0.318 0.713 -0.325 0.710 -0.333 0.707 -0.340 0.703 -0.347 0.700 -0.354 0.697 -0.362 0.693 -0.369 0.690 -0.376 0.686 -0.383 0.682 -0.390 0.678 -0.397 0.675 -0.404 0.671 -0.411 0.667 -0.418 0.663 -0.425 0.658 -0.431 0.654 -0.438 0.650 -0.445 0.646 -0.451 0.641 -0.458 0.637 -0.465 0.632 -0.471 0.627 -0.478 0.623 -0.484 0.618 -0.490 0.613 -0.497 0.608 -0.503 0.603 -0.509 0.598 -0.515 0.593 -0.522 0.588 -0.528 0.583 -0.534 0.577 -0.540 0.572 -0.545 0.567 -0.551 0.561 -0.557 0.556 -0.563 0.550 -0.569 0.544 -0.574 0.539 -0.580 0.533 -0.585 0.527 -0.591 0.521 -0.596 0.515 -0.601 0.509 -0.607 0.503 -0.612 0.497 -0.617 0.491 -0.622 0.485 -0.627 0.479 -0.632 0.472 -0.637 0.466 -0.641 0.460 -0.646 0.453 -0.651 0.447 -0.655 0.440 -0.660 0.434 -0.664 0.427 -0.669 0.420 -0.673 0.413 -0.677 0.407 -0.682 0.400 -0.686 0.393 -0.690 0.386 -0.694 0.379 -0.698 0.372 -0.701 0.365 -0.705 0.358 -0.709 0.351 -0.712 0.344 -0.716 0.337 -0.719 0.329 -0.723 0.322 -0.726 0.315 -0.729 0.308 -0.732 0.300 -0.736 0.293 -0.739 0.285 -0.741 0.278 -0.744 0.270 -0.747 0.263 -0.750 0.255 -0.752 0.248 -0.755 0.240 -0.757 0.233 -0.760 0.225 -0.762 0.217 -0.764 0.210 -0.766 0.202 -0.768 0.194 -0.770 0.186 -0.772 0.179 -0.774 0.171 -0.776 0.163 -0.777 0.155 -0.779 0.147 -0.780 0.140 -0.782 0.132 -0.783 0.124 -0.784 0.116 -0.786 0.108 -0.787 0.100 -0.788 0.092 -0.789 0.084 -0.789 0.076 -0.790 0.068 -0.791 0.060 -0.791 0.052 -0.792 0.044 -0.792 0.036 -0.793 0.028 -0.793 0.020 -0.793 0.012 -0.793 0.004 -0.793 -0.004 -0.793 -0.012 -0.793 -0.020 -0.793 -0.028 -0.792 -0.036 -0.792 -0.044 -0.791 -0.052 -0.791 -0.060 -0.790 -0.068 -0.789 -0.076 -0.789 -0.084 -0.788 -0.091 -0.787 -0.099 -0.786 -0.107 -0.785 -0.115 -0.783 -0.123 -0.782 -0.131 -0.781 -0.139 -0.779 -0.147 -0.778 -0.155 -0.776 -0.162 -0.774 -0.170 -0.772 -0.178 -0.770 -0.186 -0.769 -0.194 -0.766 -0.201 -0.764 -0.209 -0.762 -0.217 -0.760 -0.224 -0.757 -0.232 -0.755 -0.240 -0.753 -0.247 -0.750 -0.255 -0.747 -0.262 -0.744 -0.270 -0.742 -0.277 -0.739 -0.285 -0.736 -0.292 -0.733 -0.300 -0.730 -0.307 -0.726 -0.314 -0.723 -0.322 -0.720 -0.329 -0.716 -0.336 -0.713 -0.343 -0.709 -0.350 -0.705 -0.357 -0.702 -0.365 -0.698 -0.372 -0.694 -0.379 -0.690 -0.386 -0.686 -0.392 -0.682 -0.399 -0.678 -0.406 -0.673 -0.413 -0.669 -0.420 -0.665 -0.426 -0.660 -0.433 -0.656 -0.440 -0.651 -0.446 -0.647 -0.453 -0.642 -0.459 -0.637 -0.466 -0.632 -0.472 -0.627 -0.478 -0.622 -0.484 -0.617 -0.491 -0.612 -0.497 -0.607 -0.503 -0.602 -0.509 -0.596 -0.515 -0.591 -0.521 -0.586 -0.527 -0.580 -0.533 -0.575 -0.538 -0.569 -0.544 -0.563 -0.550 -0.558 -0.555 -0.552 -0.561 -0.546 -0.566 -0.540 -0.572 -0.534 -0.577 -0.528 -0.582 -0.522 -0.588 -0.516 -0.593 -0.510 -0.598 -0.504 -0.603 -0.497 -0.608 -0.491 -0.613 -0.485 -0.618 -0.478 -0.622 -0.472 -0.627 -0.465 -0.632 -0.459 -0.636 -0.452 -0.641 -0.445 -0.645 -0.439 -0.650 -0.432 -0.654 -0.425 -0.658 -0.418 -0.662 -0.411 -0.666 -0.404 -0.670 -0.398 -0.674 -0.391 -0.678 -0.383 -0.682 -0.376 -0.686 -0.369 -0.689 -0.362 -0.693 -0.355 -0.696 -0.348 -0.700 -0.340 -0.703 -0.333 -0.706 -0.326 -0.710 -0.318 -0.713 -0.311 -0.716 -0.304 -0.719 -0.296 -0.722 -0.289 -0.725 -0.281 -0.727 -0.274 -0.730 -0.266 -0.733 -0.258 -0.735 -0.251 -0.738 -0.243 -0.740 -0.236 -0.742 -0.228 -0.744 -0.220 -0.746 -0.212 -0.749 -0.205 -0.750 -0.197 -0.752 -0.189 -0.754 -0.181 -0.756 -0.173 -0.758 -0.166 -0.759 -0.158 -0.761 -0.150 -0.762 -0.142 -0.763 -0.134 -0.765 -0.126 -0.766 -0.118 -0.767 -0.110 -0.768 -0.102 -0.769 -0.094 -0.769 -0.086 -0.770 -0.078 -0.771 -0.070 -0.771 -0.062 -0.772 -0.062 -0.772 -0.054 -0.772 -0.046 -0.773 -0.038 -0.773 -0.030 -0.773 -0.022 -0.773 -0.014 -0.773 -0.006 -0.773 0.002 -0.773 0.010 -0.773 0.018 -0.772 0.026 -0.772 0.034 -0.772 0.042 -0.771 0.050 -0.770 0.058 -0.770 0.066 -0.769 0.074 -0.768 0.082 -0.767 0.090 -0.766 0.098 -0.765 0.105 -0.764 0.113 -0.762 0.121 -0.761 0.129 -0.759 0.137 -0.758 0.145 -0.756 0.153 -0.755 0.160 -0.753 0.168 -0.751 0.176 -0.749 0.184 -0.747 0.191 -0.745 0.199 -0.743 0.207 -0.740 0.214 -0.738 0.222 -0.736 0.230 -0.733 0.237 -0.731 0.245 -0.728 0.252 -0.725 0.260 -0.723 0.267 -0.720 0.275 -0.717 0.282 -0.714 0.290 -0.711 0.297 -0.707 0.304 -0.704 0.312 -0.701 0.319 -0.698 0.326 -0.694 0.333 -0.691 0.340 -0.687 0.347 -0.683 0.354 -0.680 0.362 -0.676 0.369 -0.672 0.375 -0.668 0.382 -0.664 0.389 -0.660 0.396 -0.656 0.403 -0.651 0.410 -0.647 0.416 -0.643 0.423 -0.638 0.430 -0.634 0.436 -0.629 0.443 -0.625 0.449 -0.620 0.456 -0.615 0.462 -0.610 0.468 -0.605 0.475 -0.601 0.481 -0.596 0.487 -0.590 0.493 -0.585 0.499 -0.580 0.505 -0.575 0.511 -0.570 0.517 -0.564 0.523 -0.559 0.529 -0.553 0.535 -0.548 0.541 -0.542 0.546 -0.537 0.552 -0.531 0.557 -0.525 0.563 -0.519 0.568 -0.514 0.574 -0.508 0.579 -0.502 0.584 -0.496 0.590 -0.490 0.595 -0.484 0.600 -0.477 0.605 -0.471 0.610 -0.465 0.615 -0.459 0.620 -0.452 0.625 -0.446 0.630 -0.440 0.634 -0.433 0.639 -0.427 0.644 -0.420 0.648 -0.414 0.653 -0.407 0.657 -0.400 0.661 -0.394 0.666 -0.387 0.670 -0.380 0.674 -0.373 0.678 -0.367 0.683 -0.360 0.687 -0.353 0.691 -0.346 0.695 -0.339 0.698 -0.332 0.702 -0.325 0.706 -0.318 0.710 -0.311 0.713 -0.304 0.717 -0.297 0.721 -0.289 0.724 -0.282 0.728 -0.275 0.731 -0.268 0.735 -0.261 0.738 -0.253 0.741 -0.246 0.745 -0.239 0.748 -0.231 0.751 -0.224 0.754 -0.217 0.758 -0.210 0.761 -0.202 0.764 -0.195 0.767 -0.188 0.770 -0.180 0.774 -0.173 0.777 -0.165 0.780 -0.158 0.783 -0.151 0.786 -0.143 0.790 -0.136 0.793 -0.129 0.797 -0.122 0.800 -0.115 0.804 -0.107 0.808 -0.100 0.812 -0.094 0.816 -0.087 0.821 -0.080 0.826 -0.074 0.832 -0.069 0.839 -0.065 0.846 -0.063 0.854 -0.063 0.862 -0.066 0.869 -0.069 0.876 -0.072 0.884 -0.076 0.891 -0.080 0.898 -0.084 0.905 -0.088 0.912 -0.091 0.919 -0.094 0.926 -0.098 0.934 -0.100 0.942 -0.103 0.949 -0.105 0.957 -0.107 0.965 -0.108 0.973 -0.109 0.981 -0.110 0.989 -0.110 0.997 -0.110 1.005 -0.110 1.013 -0.109 1.021 -0.107 1.029 -0.106 1.036 -0.104 1.044 -0.101 1.051 -0.098 1.059 -0.095 1.066 -0.092 1.073 -0.088 1.080 -0.084 1.086 -0.079 1.093 -0.075 1.099 -0.070 1.105 -0.064 1.111 -0.059 1.117 -0.053 1.122 -0.047 1.127 -0.041 1.132 -0.035 1.137 -0.029 1.141 -0.022 1.145 -0.015 1.149 -0.008Z","M1.161 0.004 1.164 0.012 1.166 0.019 1.169 0.026 1.172 0.034 1.175 0.041 1.178 0.049 1.180 0.057 1.182 0.064 1.185 0.072 1.187 0.080 1.188 0.088 1.190 0.095 1.192 0.103 1.193 0.111 1.195 0.119 1.196 0.127 1.197 0.135 1.198 0.143 1.198 0.151 1.199 0.159 1.200 0.167 1.200 0.175 1.201 0.183 1.201 0.191 1.201 0.199 1.201 0.207 1.201 0.215 1.201 0.223 1.200 0.231 1.200 0.239 1.200 0.247 1.199 0.255 1.198 0.263 1.198 0.270 1.197 0.278 1.196 0.286 1.195 0.294 1.194 0.302 1.193 0.310 1.192 0.318 1.190 0.326 1.189 0.334 1.188 0.342 1.186 0.350 1.185 0.357 1.183 0.365 1.181 0.373 1.179 0.381 1.177 0.389 1.176 0.396 1.174 0.404 1.171 0.412 1.169 0.420 1.167 0.427 1.165 0.435 1.163 0.443 1.160 0.450 1.158 0.458 1.155 0.465 1.153 0.473 1.150 0.481 1.147 0.488 1.145 0.496 1.142 0.503 1.139 0.511 1.136 0.518 1.133 0.525 1.130 0.533 1.127 0.540 1.124 0.548 1.120 0.555 1.117 0.562 1.114 0.569 1.110 0.577 1.107 0.584 1.104 0.591 1.100 0.598 1.096 0.605 1.093 0.613 1.089 0.620 1.085 0.627 1.082 0.634 1.078 0.641 1.074 0.648 1.070 0.655 1.066 0.662 1.062 0.669 1.058 0.676 1.054 0.682 1.049 0.689 1.045 0.696 1.041 0.703 1.037 0.709 1.032 0.716 1.028 0.723 1.023 0.729 1.019 0.736 1.014 0.743 1.010 0.749 1.005 0.756 1.000 0.762 0.996 0.769 0.991 0.775 0.986 0.781 0.981 0.788 0.976 0.794 0.971 0.800 0.966 0.807 0.961 0.813 0.956 0.819 0.951 0.825 0.946 0.831 0.941 0.837 0.935 0.843 0.930 0.849 0.925 0.855 0.919 0.861 0.914 0.867 0.908 0.873 0.903 0.879 0.897 0.885 0.892 0.890 0.886 0.896 0.881 0.902 0.875 0.907 0.869 0.913 0.863 0.918 0.858 0.924 0.852 0.930 0.846 0.935 0.840 0.940 0.834 0.946 0.828 0.951 0.822 0.956 0.816 0.962 0.810 0.967 0.804 0.972 0.798 0.977 0.792 0.982 0.785 0.987 0.779 0.992 0.773 0.997 0.767 1.002 0.760 1.007 0.754 1.012 0.748 1.017 0.741 1.021 0.735 1.026 0.728 1.031 0.722 1.035 0.715 1.040 0.708 1.045 0.702 1.049 0.695 1.053 0.689 1.058 0.682 1.062 0.675 1.067 0.668 1.071 0.662 1.075 0.655 1.079 0.648 1.083 0.641 1.088 0.634 1.092 0.627 1.096 0.620 1.100 0.613 1.104 0.606 1.107 0.599 1.111 0.592 1.115 0.585 1.119 0.578 1.122 0.571 1.126 0.564 1.130 0.557 1.133 0.549 1.137 0.542 1.140 0.535 1.144 0.528 1.147 0.521 1.150 0.513 1.154 0.506 1.157 0.499 1.160 0.491 1.163 0.484 1.166 0.476 1.169 0.469 1.172 0.462 1.175 0.454 1.178 0.447 1.181 0.439 1.184 0.432 1.187 0.424 1.189 0.417 1.192 0.409 1.195 0.401 1.197 0.394 1.200 0.386 1.202 0.379 1.204 0.371 1.207 0.363 1.209 0.356 1.211 0.348 1.214 0.340 1.216 0.332 1.218 0.325 1.220 0.317 1.222 0.309 1.224 0.302 1.226 0.294 1.228 0.286 1.230 0.278 1.231 0.270 1.233 0.262 1.235 0.255 1.236 0.247 1.238 0.239 1.239 0.231 1.241 0.223 1.242 0.215 1.244 0.207 1.245 0.200 1.246 0.192 1.247 0.184 1.249 0.176 1.250 0.168 1.251 0.160 1.252 0.152 1.253 0.144 1.254 0.136 1.255 0.128 1.255 0.120 1.256 0.112 1.257 0.104 1.257 0.096 1.258 0.088 1.259 0.080 1.259 0.072 1.260 0.064 1.260 0.056 1.260 0.048 1.261 0.040 1.261 0.032 1.261 0.024 1.261 0.016 1.261 0.008 1.261 0.000 1.261 -0.008 1.261 -0.016 1.261 -0.024 1.261 -0.032 1.261 -0.040 1.260 -0.048 1.260 -0.056 1.260 -0.064 1.259 -0.072 1.259 -0.080 1.258 -0.088 1.258 -0.096 1.257 -0.104 1.257 -0.111 1.256 -0.119 1.255 -0.127 1.254 -0.135 1.253 -0.143 1.252 -0.151 1.251 -0.159 1.250 -0.167 1.249 -0.175 1.248 -0.183 1.247 -0.191 1.246 -0.199 1.244 -0.207 1.243 -0.215 1.242 -0.222 1.240 -0.230 1.239 -0.238 1.237 -0.246 1.236 -0.254 1.234 -0.262 1.232 -0.269 1.231 -0.277 1.229 -0.285 1.227 -0.293 1.225 -0.301 1.223 -0.308 1.221 -0.316 1.219 -0.324 1.217 -0.331 1.215 -0.339 1.213 -0.347 1.211 -0.355 1.208 -0.362 1.206 -0.370 1.204 -0.377 1.201 -0.385 1.199 -0.393 1.196 -0.400 1.194 -0.408 1.191 -0.415 1.188 -0.423 1.186 -0.430 1.183 -0.438 1.180 -0.445 1.177 -0.453 1.174 -0.460 1.171 -0.468 1.168 -0.475 1.165 -0.482 1.162 -0.490 1.159 -0.497 1.156 -0.504 1.153 -0.512 1.149 -0.519 1.146 -0.526 1.143 -0.533 1.139 -0.541 1.136 -0.548 1.132 -0.555 1.129 -0.562 1.125 -0.569 1.122 -0.576 1.118 -0.584 1.114 -0.591 1.110 -0.598 1.107 -0.605 1.103 -0.612 1.099 -0.619 1.095 -0.625 1.091 -0.632 1.087 -0.639 1.083 -0.646 1.079 -0.653 1.074 -0.660 1.070 -0.666 1.066 -0.673 1.062 -0.680 1.057 -0.687 1.053 -0.693 1.048 -0.700 1.044 -0.707 1.039 -0.713 1.035 -0.720 1.030 -0.726 1.026 -0.733 1.021 -0.739 1.016 -0.746 1.011 -0.752 1.007 -0.758 1.002 -0.765 0.997 -0.771 0.992 -0.777 0.987 -0.783 0.982 -0.790 0.977 -0.796 0.972 -0.802 0.967 -0.808 0.962 -0.814 0.956 -0.820 0.951 -0.826 0.946 -0.832 0.941 -0.838 0.935 -0.844 0.930 -0.850 0.924 -0.856 0.919 -0.862 0.913 -0.867 0.908 -0.873 0.902 -0.879 0.897 -0.884 0.891 -0.890 0.885 -0.896 0.880 -0.901 0.874 -0.907 0.868 -0.912 0.862 -0.918 0.856 -0.923 0.851 -0.928 0.845 -0.934 0.839 -0.939 0.833 -0.944 0.827 -0.950 0.821 -0.955 0.814 -0.960 0.808 -0.965 0.802 -0.970 0.796 -0.975 0.790 -0.980 0.783 -0.985 0.777 -0.990 0.771 -0.995 0.765 -1.000 0.758 -1.004 0.752 -1.009 0.745 -1.014 0.739 -1.018 0.732 -1.023 0.726 -1.028 0.719 -1.032 0.713 -1.037 0.706 -1.041 0.699 -1.046 0.693 -1.050 0.686 -1.054 0.679 -1.058 0.672 -1.063 0.666 -1.067 0.659 -1.071 0.652 -1.075 0.645 -1.079 0.638 -1.083 0.631 -1.087 0.624 -1.091 0.617 -1.095 0.610 -1.099 0.603 -1.103 0.596 -1.106 0.589 -1.110 0.582 -1.114 0.575 -1.117 0.568 -1.121 0.561 -1.125 0.554 -1.128 0.547 -1.132 0.539 -1.135 0.532 -1.138 0.525 -1.142 0.517 -1.145 0.510 -1.148 0.503 -1.151 0.495 -1.154 0.488 -1.157 0.481 -1.160 0.473 -1.163 0.466 -1.166 0.458 -1.169 0.451 -1.172 0.444 -1.175 0.436 -1.178 0.428 -1.180 0.421 -1.183 0.413 -1.185 0.406 -1.188 0.398 -1.190 0.391 -1.193 0.383 -1.195 0.375 -1.198 0.368 -1.200 0.360 -1.202 0.352 -1.204 0.345 -1.207 0.337 -1.209 0.329 -1.211 0.322 -1.213 0.314 -1.215 0.306 -1.217 0.298 -1.219 0.291 -1.220 0.283 -1.222 0.275 -1.224 0.267 -1.226 0.259 -1.227 0.251 -1.229 0.244 -1.230 0.236 -1.232 0.228 -1.233 0.220 -1.234 0.212 -1.236 0.204 -1.237 0.196 -1.238 0.188 -1.239 0.181 -1.241 0.173 -1.242 0.165 -1.243 0.157 -1.244 0.149 -1.245 0.141 -1.245 0.133 -1.246 0.125 -1.247 0.117 -1.248 0.109 -1.248 0.101 -1.249 0.093 -1.250 0.085 -1.250 0.077 -1.251 0.069 -1.251 0.061 -1.251 0.053 -1.252 0.045 -1.252 0.037 -1.252 0.029 -1.252 0.021 -1.252 0.013 -1.252 0.005 -1.252 -0.003 -1.252 -0.011 -1.252 -0.019 -1.252 -0.027 -1.252 -0.035 -1.252 -0.043 -1.251 -0.051 -1.251 -0.059 -1.251 -0.067 -1.250 -0.075 -1.250 -0.083 -1.249 -0.091 -1.249 -0.099 -1.248 -0.107 -1.247 -0.115 -1.246 -0.123 -1.246 -0.131 -1.245 -0.139 -1.244 -0.146 -1.243 -0.154 -1.242 -0.162 -1.241 -0.170 -1.240 -0.178 -1.239 -0.186 -1.237 -0.194 -1.236 -0.202 -1.235 -0.210 -1.234 -0.218 -1.232 -0.226 -1.231 -0.233 -1.229 -0.241 -1.228 -0.249 -1.226 -0.257 -1.224 -0.265 -1.223 -0.273 -1.221 -0.280 -1.219 -0.288 -1.217 -0.296 -1.215 -0.304 -1.213 -0.312 -1.211 -0.319 -1.209 -0.327 -1.207 -0.335 -1.205 -0.342 -1.203 -0.350 -1.201 -0.358 -1.198 -0.366 -1.196 -0.373 -1.194 -0.381 -1.191 -0.388 -1.189 -0.396 -1.186 -0.404 -1.184 -0.411 -1.181 -0.419 -1.178 -0.426 -1.176 -0.434 -1.173 -0.441 -1.170 -0.449 -1.167 -0.456 -1.164 -0.464 -1.161 -0.471 -1.158 -0.479 -1.155 -0.486 -1.152 -0.493 -1.149 -0.501 -1.146 -0.508 -1.143 -0.515 -1.139 -0.523 -1.136 -0.530 -1.133 -0.537 -1.129 -0.544 -1.126 -0.552 -1.122 -0.559 -1.119 -0.566 -1.115 -0.573 -1.111 -0.580 -1.108 -0.587 -1.104 -0.594 -1.100 -0.601 -1.096 -0.608 -1.092 -0.615 -1.088 -0.622 -1.084 -0.629 -1.080 -0.636 -1.076 -0.643 -1.072 -0.650 -1.068 -0.657 -1.064 -0.664 -1.060 -0.671 -1.055 -0.677 -1.051 -0.684 -1.047 -0.691 -1.042 -0.697 -1.038 -0.704 -1.033 -0.711 -1.029 -0.717 -1.024 -0.724 -1.020 -0.730 -1.015 -0.737 -1.010 -0.743 -1.006 -0.750 -1.001 -0.756 -0.996 -0.763 -0.991 -0.769 -0.986 -0.775 -0.981 -0.782 -0.976 -0.788 -0.971 -0.794 -0.966 -0.800 -0.961 -0.807 -0.956 -0.813 -0.951 -0.819 -0.946 -0.825 -0.941 -0.831 -0.935 -0.837 -0.930 -0.843 -0.925 -0.849 -0.919 -0.855 -0.914 -0.861 -0.908 -0.866 -0.903 -0.872 -0.897 -0.878 -0.892 -0.884 -0.886 -0.889 -0.880 -0.895 -0.875 -0.901 -0.869 -0.906 -0.863 -0.912 -0.857 -0.917 -0.852 -0.923 -0.846 -0.928 -0.840 -0.934 -0.834 -0.939 -0.828 -0.944 -0.822 -0.950 -0.816 -0.955 -0.810 -0.960 -0.804 -0.965 -0.798 -0.970 -0.791 -0.976 -0.785 -0.981 -0.779 -0.986 -0.773 -0.991 -0.766 -0.996 -0.760 -1.000 -0.754 -1.005 -0.747 -1.010 -0.741 -1.015 -0.735 -1.020 -0.728 -1.024 -0.722 -1.029 -0.715 -1.034 -0.708 -1.038 -0.702 -1.043 -0.695 -1.047 -0.689 -1.052 -0.682 -1.056 -0.675 -1.060 -0.668 -1.065 -0.662 -1.069 -0.655 -1.073 -0.648 -1.077 -0.641 -1.082 -0.634 -1.086 -0.627 -1.090 -0.621 -1.094 -0.614 -1.098 -0.607 -1.102 -0.600 -1.105 -0.593 -1.109 -0.586 -1.113 -0.579 -1.117 -0.571 -1.121 -0.564 -1.124 -0.557 -1.128 -0.550 -1.131 -0.543 -1.135 -0.536 -1.138 -0.528 -1.142 -0.521 -1.145 -0.514 -1.149 -0.507 -1.152 -0.499 -1.155 -0.492 -1.158 -0.485 -1.161 -0.477 -1.164 -0.470 -1.168 -0.462 -1.171 -0.455 -1.174 -0.448 -1.176 -0.440 -1.179 -0.433 -1.182 -0.425 -1.185 -0.418 -1.188 -0.410 -1.190 -0.402 -1.193 -0.395 -1.195 -0.387 -1.198 -0.380 -1.201 -0.372 -1.203 -0.364 -1.205 -0.357 -1.208 -0.349 -1.210 -0.341 -1.212 -0.334 -1.214 -0.326 -1.217 -0.318 -1.219 -0.311 -1.221 -0.303 -1.223 -0.295 -1.225 -0.287 -1.227 -0.279 -1.228 -0.272 -1.230 -0.264 -1.232 -0.256 -1.234 -0.248 -1.235 -0.240 -1.237 -0.233 -1.238 -0.225 -1.240 -0.217 -1.241 -0.209 -1.243 -0.201 -1.244 -0.193 -1.245 -0.185 -1.247 -0.177 -1.248 -0.169 -1.249 -0.162 -1.250 -0.154 -1.251 -0.146 -1.252 -0.138 -1.253 -0.130 -1.254 -0.122 -1.255 -0.114 -1.256 -0.106 -1.256 -0.098 -1.257 -0.090 -1.258 -0.082 -1.258 -0.074 -1.259 -0.066 -1.259 -0.058 -1.260 -0.050 -1.260 -0.048 -1.260 -0.040 -1.260 -0.032 -1.261 -0.024 -1.261 -0.016 -1.261 -0.008 -1.261 0.000 -1.261 0.008 -1.261 0.016 -1.261 0.024 -1.261 0.032 -1.261 0.040 -1.261 0.048 -1.261 0.056 -1.260 0.064 -1.260 0.072 -1.260 0.080 -1.259 0.088 -1.259 0.096 -1.258 0.104 -1.257 0.112 -1.257 0.120 -1.256 0.128 -1.255 0.136 -1.255 0.144 -1.254 0.152 -1.253 0.160 -1.252 0.168 -1.251 0.176 -1.250 0.184 -1.249 0.192 -1.247 0.199 -1.246 0.207 -1.245 0.215 -1.244 0.223 -1.242 0.231 -1.241 0.239 -1.239 0.247 -1.238 0.255 -1.236 0.262 -1.235 0.270 -1.233 0.278 -1.231 0.286 -1.230 0.294 -1.228 0.301 -1.226 0.309 -1.224 0.317 -1.222 0.325 -1.220 0.332 -1.218 0.340 -1.216 0.348 -1.214 0.356 -1.211 0.363 -1.209 0.371 -1.207 0.378 -1.205 0.386 -1.202 0.394 -1.200 0.401 -1.197 0.409 -1.195 0.416 -1.192 0.424 -1.189 0.432 -1.187 0.439 -1.184 0.447 -1.181 0.454 -1.178 0.461 -1.175 0.469 -1.172 0.476 -1.169 0.484 -1.166 0.491 -1.163 0.498 -1.160 0.506 -1.157 0.513 -1.154 0.520 -1.150 0.528 -1.147 0.535 -1.144 0.542 -1.140 0.549 -1.137 0.557 -1.133 0.564 -1.130 0.571 -1.126 0.578 -1.123 0.585 -1.119 0.592 -1.115 0.599 -1.111 0.606 -1.107 0.613 -1.104 0.620 -1.100 0.627 -1.096 0.634 -1.092 0.641 -1.088 0.648 -1.083 0.655 -1.079 0.662 -1.075 0.668 -1.071 0.675 -1.067 0.682 -1.062 0.688 -1.058 0.695 -1.054 0.702 -1.049 0.708 -1.045 0.715 -1.040 0.722 -1.035 0.728 -1.031 0.735 -1.026 0.741 -1.021 0.747 -1.017 0.754 -1.012 0.760 -1.007 0.767 -1.002 0.773 -0.997 0.779 -0.992 0.785 -0.987 0.792 -0.982 0.798 -0.977 0.804 -0.972 0.810 -0.967 0.816 -0.962 0.822 -0.956 0.828 -0.951 0.834 -0.946 0.840 -0.940 0.846 -0.935 0.852 -0.930 0.858 -0.924 0.863 -0.919 0.869 -0.913 0.875 -0.907 0.881 -0.902 0.886 -0.896 0.892 -0.890 0.897 -0.885 0.903 -0.879 0.908 -0.873 0.914 -0.867 0.919 -0.861 0.925 -0.855 0.930 -0.849 0.935 -0.843 0.940 -0.837 0.946 -0.831 0.951 -0.825 0.956 -0.819 0.961 -0.813 0.966 -0.807 0.971 -0.800 0.976 -0.794 0.981 -0.788 0.986 -0.781 0.991 -0.775 0.995 -0.769 1.000 -0.762 1.005 -0.756 1.010 -0.749 1.014 -0.743 1.019 -0.736 1.023 -0.730 1.028 -0.723 1.032 -0.716 1.037 -0.710 1.041 -0.703 1.045 -0.696 1.049 -0.689 1.054 -0.682 1.058 -0.676 1.062 -0.669 1.066 -0.662 1.070 -0.655 1.074 -0.648 1.078 -0.641 1.082 -0.634 1.085 -0.627 1.089 -0.620 1.093 -0.613 1.096 -0.606 1.100 -0.598 1.103 -0.591 1.107 -0.584 1.110 -0.577 1.114 -0.570 1.117 -0.562 1.120 -0.555 1.124 -0.548 1.127 -0.540 1.130 -0.533 1.133 -0.526 1.136 -0.518 1.139 -0.511 1.142 -0.503 1.144 -0.496 1.147 -0.488 1.150 -0.481 1.153 -0.473 1.155 -0.466 1.158 -0.458 1.160 -0.450 1.163 -0.443 1.165 -0.435 1.167 -0.427 1.169 -0.420 1.171 -0.412 1.174 -0.404 1.176 -0.397 1.177 -0.389 1.179 -0.381 1.181 -0.373 1.183 -0.365 1.185 -0.358 1.186 -0.350 1.188 -0.342 1.189 -0.334 1.190 -0.326 1.192 -0.318 1.193 -0.310 1.194 -0.302 1.195 -0.294 1.196 -0.286 1.197 -0.279 1.198 -0.271 1.198 -0.263 1.199 -0.255 1.200 -0.247 1.200 -0.239 1.200 -0.231 1.201 -0.223 1.201 -0.215 1.201 -0.207 1.201 -0.199 1.201 -0.191 1.201 -0.183 1.200 -0.175 1.200 -0.167 1.199 -0.159 1.198 -0.151 1.198 -0.143 1.197 -0.135 1.196 -0.127 1.195 -0.119 1.193 -0.111 1.192 -0.103 1.190 -0.095 1.188 -0.088 1.187 -0.080 1.185 -0.072 1.182 -0.064 1.180 -0.057 1.178 -0.049 1.175 -0.042 1.172 -0.034 1.169 -0.027 1.166 -0.019 1.164 -0.012 1.161 -0.004Z"]};

  // the colors are the custom properties of theme/beeson.css, hence the drawing follows a flip of the
  // mode without a redraw. the primary is blue as the Earth, the secondary grey as the Moon, and their
  // paths about the barycenter, in the diagram and in the dial, are in the colors of the two, and the
  // paths in the diagram are drawn heavier than the axes, which are grey as the Moon. the third
  // body is violet from the stage mark on. the L1 Lyapunov orbit is drawn in --text, and
  // what a forcing adds in --yellow of media/talk.css
  const CSS = `
.reveal .cr3bp-frame { pointer-events: none; }
.reveal .slides section .figure-box.cr3bp-frame > svg { overflow: visible; }
.reveal .cr3bp-frame .label { position: absolute; left: 0; top: 0; white-space: nowrap; line-height: 1; font-size: 36px; color: var(--text); opacity: 0; filter: drop-shadow(0 0 3px var(--bg)) drop-shadow(0 0 1px var(--bg)); }
.reveal .cr3bp-frame .label[data-lab="X"], .reveal .cr3bp-frame .label[data-lab="Y"] { color: var(--subtle); }
.cr3bp-frame svg .axis-i { stroke: var(--subtle); fill: var(--subtle); }
.cr3bp-frame svg .axis-r { stroke: var(--text); fill: var(--text); }
.cr3bp-frame svg .path { fill: none; }
.cr3bp-frame svg .m1 { fill: var(--data-2); }
.cr3bp-frame svg .m2 { fill: var(--subtle); }
.cr3bp-frame svg .leader { stroke: var(--subtle); }
.cr3bp-frame svg .seg { stroke: var(--text); }
.cr3bp-frame svg .body { fill: var(--text); transition: fill 400ms ease-out; }
.cr3bp-frame.marked svg .body { fill: var(--violet); }
.reveal .cr3bp-frame .label[data-lab^="L"] { color: var(--accent); }
.reveal .cr3bp-frame .label[data-lab="L4"], .reveal .cr3bp-frame .label[data-lab="L5"] { color: var(--violet); }
.cr3bp-frame svg .lpoint { stroke: var(--accent); stroke-width: 3px; }
.cr3bp-frame svg .triangular .lpoint { stroke: var(--violet); }
.cr3bp-frame svg path { stroke-width: 1.5px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.cr3bp-frame svg .realm { fill: var(--blue); fill-opacity: 0.15; stroke: none; }
.cr3bp-frame svg .forbidden { fill-rule: evenodd; stroke: none; }
.cr3bp-frame svg .ring { fill: none; stroke: var(--subtle); vector-effect: none; stroke-dasharray: 1 2; }
.reveal .cr3bp-frame .cr3bp-manifolds { position: absolute; left: 0; top: 0; width: 100%; height: 100%; opacity: 0; }
.cr3bp-frame svg .hatch { stroke: var(--subtle); stroke-opacity: 0.8; stroke-width: 0.008px; vector-effect: none; }
.cr3bp-frame svg line { stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
.cr3bp-frame svg circle.path { stroke-width: 2px; vector-effect: non-scaling-stroke; }
.cr3bp-frame svg polygon { stroke: none; }
.cr3bp-frame svg .edge { fill: none; stroke: var(--yellow); stroke-width: 2px; }
.cr3bp-frame svg .dial ellipse { fill: none; stroke: var(--subtle); stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
.cr3bp-frame svg :is(.path, ellipse).path-m1 { stroke: var(--data-2); }
.cr3bp-frame svg :is(.path, ellipse).path-m2 { stroke: var(--subtle); }
.cr3bp-frame svg .dial .arc { fill: none; stroke: var(--yellow); stroke-width: 2px; }
.cr3bp-frame svg .dial .barycenter { fill: var(--text); }
.cr3bp-frame svg .dial .sun { fill: var(--yellow); }
.cr3bp-frame svg .sunward { stroke: var(--yellow); fill: var(--yellow); }
.cr3bp-frame svg .sunward line { stroke-width: 3px; }
.reveal .cr3bp-frame .label:is([data-lab="theta"], [data-lab="thetaS"], [data-lab="sun"]) { color: var(--yellow); }
.reveal .cr3bp-frame .label:is([data-lab="drawn"], [data-lab="drawn-e"]) { font-size: 32px; line-height: 1.2; text-align: center; color: var(--muted); }
`;

  const num = (v, d) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
  const deg = (a) => (a * 180) / Math.PI;
  const ease = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
  const rot = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  // the same test as Orbits.reduced in src/orbits.ts, with the print view of reveal.js added
  const still = () => {
    const q = location.search;
    return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still')
      || /[?&]still\b/.test(q) || /print-pdf/.test(q) || !!window.Reveal?.isPrintView?.();
  };

  function addStyle() {
    if (document.getElementById('cr3bp-frame-style')) return;
    const style = document.createElement('style');
    style.id = 'cr3bp-frame-style';
    style.textContent = CSS;
    document.head.append(style);
  }

  function node(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    parent?.append(e);
    return e;
  }

  // an arrowhead with its tip at (x, y), pointing at the angle a, nondimensional
  function head(parent, x, y, a, len = 0.045, half = 0.018) {
    const [bx, by] = [x - len * Math.cos(a), y - len * Math.sin(a)];
    const [nx, ny] = [-Math.sin(a) * half, Math.cos(a) * half];
    return node('polygon', { points: `${x},${y} ${bx + nx},${by + ny} ${bx - nx},${by - ny}` }, parent);
  }

  // a pair of axes through the origin, each with an arrowhead at its positive end
  function axes(parent, cls) {
    const g = node('g', { class: cls }, parent);
    node('line', { x1: -AXIS, y1: 0, x2: AXIS - 0.03, y2: 0 }, g);
    node('line', { x1: 0, y1: -AXIS, x2: 0, y2: AXIS - 0.03 }, g);
    head(g, AXIS, 0, 0);
    head(g, 0, AXIS, Math.PI / 2);
    return g;
  }

  // twice the least value over the momenta of minus the Hamiltonian of the planar CR3BP at (x, y),
  // i.e. 2 Omega, hence Hill's region at the Jacobi constant C is where it is at least C
  const potential = (mu, x, y) => x * x + y * y + (2 * (1 - mu)) / Math.hypot(x + mu, y) + (2 * mu) / Math.hypot(x - 1 + mu, y);

  // the term of the Sun in the Hamiltonian of the BCR4BP at (x, y), with cos and sin the cosine and the
  // sine of the angle of the Sun, without its constant -mass/distance: -mass/rho + mass/distance
  // + mass (x cos + y sin)/distance^2, where rho is the distance to the Sun. the first two terms are
  // written as one, since each is about 846
  const solar = (x, y, cos, sin) => {
    const { mass, distance: d } = SUN;
    const u = x * cos + y * sin, r2 = x * x + y * y, rho = Math.sqrt(d * d - 2 * d * u + r2);
    return mass * (u / (d * d) - (2 * d * u - r2) / (rho * d * (rho + d)));
  };

  // the margin of the instantaneous Hill's region at (x, y), positive inside it: -2 min_p (H + dH) - C,
  // where dH is e times the term of the ER3BP at the true anomaly f, e cos f/(1 + e cos f) Omega, plus
  // s times the term of the Sun at the angle a, as drawn, i.e. at SUN.drawn times its strength. e and s
  // are 0 or 1, or between them during a fade
  const margin = (mu, C, x, y, e, f, s, a) => {
    const ec = ECCENTRICITY * Math.cos(f);
    return potential(mu, x, y) * (1 - (e * ec) / (1 + ec)) - (s ? 2 * s * SUN.drawn * solar(x, y, Math.cos(a), Math.sin(a)) : 0) - C;
  };

  // the grid of the contours of a mass ratio: its step, its corner, and 2 Omega at its nodes. a column
  // of nodes passes through L2 and a row through the x axis, so that the thin wall at L2 is sampled
  let grid = null;
  function gridOf(mu) {
    if (grid?.mu === mu) return grid;
    const n = CELLS + 1, h = (2 * EXTENT) / CELLS;
    const x0 = STRUCTURES.L[1][0] - h * Math.round((STRUCTURES.L[1][0] + EXTENT) / h), y0 = -EXTENT;
    const w = new Float64Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) w[j * n + i] = potential(mu, x0 + i * h, y0 + j * h);
    grid = { mu, n, h, x0, y0, w, g: new Float64Array(n * n), px: new Float64Array(2 * n * n), py: new Float64Array(2 * n * n),
      la: new Int32Array(2 * n * n).fill(-1), lb: new Int32Array(2 * n * n).fill(-1) };
    return grid;
  }

  // the boundaries of the instantaneous Hill's region, each a closed loop [x, y, x, y, ...], by marching
  // squares. the crossing of an edge of the grid is a point with the index of the edge, a horizontal
  // edge with the index of its left node and a vertical one with n^2 plus the index of its lower node,
  // and la and lb are the two points joined to it by the segments of the two cells of the edge
  function region(mu, C, e, f, s, a) {
    const { n, h, x0, y0, w, g, px, py, la, lb } = gridOf(mu);
    const ec = ECCENTRICITY * Math.cos(f), k = 1 - (e * ec) / (1 + ec), cos = Math.cos(a), sin = Math.sin(a);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const q = j * n + i;
        g[q] = w[q] * k - C - (s ? 2 * s * SUN.drawn * solar(x0 + i * h, y0 + j * h, cos, sin) : 0);
      }
    }
    const ids = [];
    const cross = (id, q1, q2, x1, y1, dx, dy) => {
      if (la[id] < 0 && lb[id] < 0) {
        const t = g[q1] / (g[q1] - g[q2]);
        px[id] = x1 + t * dx;
        py[id] = y1 + t * dy;
        ids.push(id);
      }
      return id;
    };
    const join = (p, q) => {
      if (la[p] < 0) la[p] = q; else lb[p] = q;
      if (la[q] < 0) la[q] = p; else lb[q] = p;
    };
    for (let j = 0; j < n - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const q = j * n + i, A = g[q], B = g[q + 1], Cn = g[q + n + 1], D = g[q + n];
        const kind = (A < 0 ? 1 : 0) | (B < 0 ? 2 : 0) | (Cn < 0 ? 4 : 0) | (D < 0 ? 8 : 0);
        if (kind === 0 || kind === 15) continue;
        const x = x0 + i * h, y = y0 + j * h;
        const bottom = () => cross(q, q, q + 1, x, y, h, 0), top = () => cross(q + n, q + n, q + n + 1, x, y + h, h, 0);
        const left = () => cross(n * n + q, q, q + n, x, y, 0, h), right = () => cross(n * n + q + 1, q + 1, q + n + 1, x + h, y, 0, h);
        // at a saddle, the two forbidden corners are joined when the middle of the cell is forbidden
        const inside = A + B + Cn + D < 0;
        switch (kind) {
          case 1: case 14: join(left(), bottom()); break;
          case 2: case 13: join(bottom(), right()); break;
          case 4: case 11: join(right(), top()); break;
          case 8: case 7: join(left(), top()); break;
          case 3: case 12: join(left(), right()); break;
          case 6: case 9: join(bottom(), top()); break;
          default:
            if ((kind === 5) === inside) { join(left(), top()); join(bottom(), right()); }
            else { join(left(), bottom()); join(right(), top()); }
        }
      }
    }
    const loops = [];
    for (const start of ids) {
      if (la[start] < 0) continue;
      const loop = [];
      let cur = start, prev = -1;
      do {
        loop.push(px[cur], py[cur]);
        const next = la[cur] !== prev ? la[cur] : lb[cur];
        la[cur] = lb[cur] = -1;
        prev = cur;
        cur = next;
      } while (cur >= 0 && la[cur] >= 0);
      loops.push(loop);
    }
    for (const id of ids) la[id] = lb[id] = -1;
    return loops;
  }

  const pathOf = (loops) => loops.map((l) => `M${l.map((v) => v.toFixed(4)).join(' ')}Z`).join('');

  class Diagram {
    constructor(el) {
      this.el = el;
      // the mass ratio of the stage equilibria on, the one before it, and the one drawn, which follows
      // the stage as the zoom does
      this.muAfter = num(el.dataset.mu, 0.2);
      this.muBefore = num(el.dataset.muBefore, this.muAfter);
      this.mu = this.muAfter;
      // data-turn is the period of the two masses on the slide, in s
      this.omega = TAU / num(el.dataset.turn, 10);
      // data-ramp is the time in s over which a forcing grows to its strength, at a constant rate and at
      // the phase of RAMP_START. the true anomaly or the Sun then advances once the strength is reached
      this.ramp = num(el.dataset.ramp, 0);
      // data-dial is the place of the barycenter of the dial in the rotating frame and the scale of the
      // dial, as "x y scale"
      const [dx, dy, dk] = (el.dataset.dial ?? '').trim().split(/\s+/).map(Number);
      this.dial = Number.isFinite(dk) ? { x: dx, y: dy, k: dk } : { x: DIAL.x, y: DIAL.y, k: 1 };
      // a diagram cloned with its slide, as in the print view, carries the drawing of its original
      for (const old of el.querySelectorAll(':scope > svg.cr3bp-svg, :scope > canvas.cr3bp-manifolds')) old.remove();
      this.labels = {};
      for (const l of el.querySelectorAll('.label[data-lab]')) this.labels[l.dataset.lab] = l;
      this.build();
      this.clock = 0;
      this.phi = STILL_ANGLE;
      this.bodyTime = 0;
      this.view = { kind: 'inertial', psi: 0 };
      this.stage = -1;
      this.op = Object.fromEntries(Object.keys(OPACITY).map((k) => [k, 0]));
      this.zoom = 1;
      // the zoom into the orbit at the stage manifolds, from 0 to 1, and the times at which the staged
      // structures were reached, in s of this.clock, or -Infinity when they are shown complete
      this.focus = 0;
      this.at = { integral: -Infinity, hill: -Infinity, manifolds: -Infinity };
      // the stage without a fragment, the strengths of the forcing of the ER3BP and of the Sun, from 0
      // to 1, the true anomaly, and the angle of the Sun in the rotating frame
      this.base = STAGES[el.dataset.stage] ?? 0;
      // the px per unit of the view at zoom 1, SCALE times data-scale, e.g. 1.5 for a larger diagram
      this.unit = SCALE * (Number(el.dataset.scale) || 1);
      this.force = { e: 0, s: 0 };
      this.f = STILL.f;
      this.sun = STILL.sun;
      // the true anomaly and the angle of the Sun from which the turns of a forcing are counted
      this.f0 = this.f;
      this.sun0 = this.sun;
      this.raf = 0;
    }

    build() {
      const W = this.el.offsetWidth || 600, H = this.el.offsetHeight || 800;
      this.cx = W * CENTER[0];
      this.cy = H * CENTER[1];
      const svg = node('svg', { class: 'cr3bp-svg', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
      this.el.prepend(svg);
      // the drawing is made in nondimensional units, with y up
      this.root = node('g', {}, svg);
      const group = () => node('g', {}, this.root);
      this.g = { hill: group(), paths: group(), inertial: group(), rotating: group(), coords: group(), body: group(), masses: group(), equilibria: group(), sun: group() };
      this.g.anomaly = node('g', { class: 'dial', transform: `translate(${this.dial.x} ${this.dial.y}) scale(${this.dial.k})` }, this.root);
      this.g.triangular = node('g', { class: 'triangular' }, this.root);
      // the structures turn with the rotating frame, and they are left empty at another mass ratio
      this.structures = Math.abs(this.muAfter - STRUCTURES.mu) < 1e-9;
      if (this.structures) {
        // the forbidden region is hatched at 45 degrees, as in the figures of Rosengren et al. the id of
        // the pattern is unique, since a diagram is cloned for each step in the print view
        const id = `cr3bp-hatch-${++hatches}`;
        this.pattern = node('pattern', { id, patternUnits: 'userSpaceOnUse', width: HATCH, height: HATCH, patternTransform: 'rotate(45)' }, node('defs', {}, svg));
        node('path', { class: 'hatch', d: `M0 0V${HATCH}` }, this.pattern);
        const iris = `cr3bp-iris-${hatches}`;
        this.iris = node('circle', { cx: 0, cy: 0, r: IRIS_RADIUS }, node('clipPath', { id: iris }, this.pattern.parentNode));
        this.realm = node('g', { 'clip-path': `url(#${iris})` }, this.g.hill);
        node('path', { class: 'realm', d: STRUCTURES.rings[0] }, this.realm);
        this.hatching = node('path', { class: 'forbidden', d: STRUCTURES.rings.join(' '), fill: `url(#${id})` }, this.g.hill);
        // the rings are traced with a dash as long as each, from their points nearest L2
        this.rings = STRUCTURES.rings.map((d) => node('path', { class: 'ring', d, pathLength: 1 }, this.g.hill));
        // the boundary of the instantaneous Hill's region of a forced model, and the forcing drawn
        this.edge = node('path', { class: 'edge' }, this.g.hill);
        this.drawn = '';
        // each libration point is a cross, which keeps its size on the slide as the view zooms
        const h = 0.028;
        this.crosses = STRUCTURES.L.map((_, i) => {
          const g = node('g', {}, i < 3 ? this.g.equilibria : this.g.triangular);
          node('line', { class: 'lpoint', x1: -h, y1: -h, x2: h, y2: h }, g);
          node('line', { class: 'lpoint', x1: -h, y1: h, x2: h, y2: -h }, g);
          return g;
        });
        this.manifolds = prepare(window.CR3BP_MANIFOLDS);
        if (this.manifolds) {
          this.canvas = document.createElement('canvas');
          this.canvas.className = 'cr3bp-manifolds';
          this.canvas.setAttribute('aria-hidden', 'true');
          svg.after(this.canvas);
          this.ratio = 0;
          this.traced = '';
        }
      }
      // the dial of the true anomaly: the ellipses of the secondary and of the primary, with the
      // barycenter at a focus of each, the line from the barycenter to the periapsis of the secondary,
      // the line of the two bodies, the arc of the true anomaly, and the bodies. the ellipses, the
      // line to the periapsis, and the bodies are set in forcing, since the ellipses grow with it
      const k = this.dial.k;
      this.ellipses = [node('ellipse', { class: 'path-m2', cy: 0 }, this.g.anomaly), node('ellipse', { class: 'path-m1', cy: 0 }, this.g.anomaly)];
      this.periapsis = node('line', { class: 'leader', x1: 0, y1: 0, y2: 0 }, this.g.anomaly);
      this.hand = node('line', { class: 'seg' }, this.g.anomaly);
      this.arc = node('path', { class: 'arc' }, this.g.anomaly);
      node('circle', { class: 'barycenter', r: 0.012 }, this.g.anomaly);
      this.earth = node('circle', { class: 'm1', r: R1 / k }, this.g.anomaly);
      this.moon = node('circle', { class: 'm2', r: R2 / k }, this.g.anomaly);
      this.eccentricity = -1;
      // the dial of the angle of the Sun: the circle of the Sun, the x axis up to it, the line to the
      // Sun, the arc of the angle, and the bodies, of which the primary and the secondary are at rest
      const { x: sx, r: sr, m1: s1, m2: s2 } = SUN_DIAL;
      this.solar = node('g', { class: 'dial', transform: `translate(${this.dial.x + sx * k} ${this.dial.y}) scale(${k})` }, this.g.sun);
      node('ellipse', { cx: 0, cy: 0, rx: sr, ry: sr }, this.solar);
      node('line', { class: 'leader', x1: 0, y1: 0, x2: sr, y2: 0 }, this.solar);
      this.sunHand = node('line', { class: 'seg', x1: 0, y1: 0 }, this.solar);
      this.sunArc = node('path', { class: 'arc' }, this.solar);
      node('circle', { class: 'barycenter', r: 0.012 }, this.solar);
      node('circle', { class: 'm1', cx: s1, cy: 0, r: R1 / k }, this.solar);
      node('circle', { class: 'm2', cx: s2, cy: 0, r: R2 / k }, this.solar);
      this.sunDisc = node('circle', { class: 'sun', r: 0 }, this.solar);
      // the arrow to the Sun, drawn along the x axis and turned to the Sun in render
      this.sunward = node('g', { class: 'sunward' }, this.g.sun);
      node('line', { x1: SUNWARD[0], y1: 0, x2: SUNWARD[1] - 0.06, y2: 0 }, this.sunward);
      head(this.sunward, SUNWARD[1], 0, 0, 0.09, 0.036);
      this.path1 = node('circle', { class: 'path path-m1', cx: 0, cy: 0 }, this.g.paths);
      this.path2 = node('circle', { class: 'path path-m2', cx: 0, cy: 0 }, this.g.paths);
      this.inertialAxes = axes(this.g.inertial, 'axis-i');
      this.rotatingAxes = axes(this.g.rotating, 'axis-r');
      this.leader = node('line', { class: 'leader' }, this.g.coords);
      this.seg1 = node('line', { class: 'seg' }, this.g.body);
      this.seg2 = node('line', { class: 'seg' }, this.g.body);
      this.body = node('circle', { class: 'body', r: RB }, this.g.body);
      // the two masses are turned together in this.line
      this.line = node('g', {}, this.g.masses);
      this.m1 = node('circle', { class: 'm1', cy: 0, r: R1 }, this.line);
      this.m2 = node('circle', { class: 'm2', cy: 0, r: R2 }, this.line);
    }

    // the stage set by the shown fragments of the slide, or the one of data-stage without such a fragment
    target() {
      let best = null;
      for (const f of this.el.closest('section')?.querySelectorAll('.fragment.visible[data-cr3bp-stage]') ?? []) {
        if (!best || num(f.dataset.fragmentIndex, 0) >= num(best.dataset.fragmentIndex, 0)) best = f;
      }
      return best ? (STAGES[best.dataset.cr3bpStage] ?? 0) : this.base;
    }

    // the angle psi of the view and its rate at this.clock. at the end of a turn of the view,
    // this.view is set to the state that follows the turn
    psi() {
      const v = this.view;
      if (v.kind === 'inertial') return [v.psi, 0];
      if (v.kind === 'rotating') return [this.phi - v.target, this.omega];
      const s = Math.min(1, (this.clock - v.t0) / v.T);
      if (s >= 1) {
        this.view = v.then;
        return this.psi();
      }
      const s2 = s * s, s3 = s2 * s;
      const p = (2 * s3 - 3 * s2 + 1) * v.p0 + (s3 - 2 * s2 + s) * v.T * v.m0 + (-2 * s3 + 3 * s2) * v.p1 + (s3 - s2) * v.T * v.m1;
      const dp = ((6 * s2 - 6 * s) * v.p0 + (3 * s2 - 4 * s + 1) * v.T * v.m0 + (-6 * s2 + 6 * s) * v.p1 + (3 * s2 - 2 * s) * v.T * v.m1) / v.T;
      return [p, dp];
    }

    rotating() {
      return this.view.kind === 'rotating' || (this.view.kind === 'turn' && this.view.then.kind === 'rotating');
    }

    // starts a turn of the view from its angle and rate now. into the rotating frame, the two masses
    // are brought to rest on the horizontal axis at the whole turn nearest to where they would coast
    // in TURN. back to the inertial frame, the view is brought to rest at its nearest whole turn. the
    // end is chosen for a turn of TURN, and the turn is then lengthened to keep its mean rate under
    // TURN_RATE, with the same end
    turn(toRotating) {
      const [p0, m0] = this.psi();
      const end = toRotating
        ? TAU * Math.round((this.phi - p0 + ((this.omega - m0) * TURN) / 2) / TAU)
        : TAU * Math.round((p0 + (m0 * TURN) / 2) / TAU);
      const at = (T) => (toRotating ? this.phi + this.omega * T - end : end);
      const T = Math.max(TURN, Math.abs(at(TURN) - p0) / TURN_RATE);
      const then = toRotating ? { kind: 'rotating', target: end } : { kind: 'inertial', psi: end };
      this.view = { kind: 'turn', t0: this.clock, T, p0, m0, p1: at(T), m1: toRotating ? this.omega : 0, then };
    }

    opacityTarget(name) {
      // the coordinates under the two masses are shown once the masses are at rest
      if (name === 'coords' && this.view.kind === 'turn') return 0;
      return OPACITY[name][Math.max(0, this.stage)];
    }

    zoomTarget() {
      return this.structures && this.stage >= STAGES.equilibria ? ZOOM : 1;
    }

    muTarget() {
      return this.stage >= STAGES.equilibria ? this.muAfter : this.muBefore;
    }

    // the strength of each forcing at the stage
    forceTarget() {
      return { e: this.stage === STAGES.elliptic ? 1 : 0, s: this.stage === STAGES.bicircular ? 1 : 0 };
    }

    focusTarget() {
      if (!this.manifolds || this.stage !== STAGES.manifolds) return 0;
      const t = this.clock - this.at.manifolds;
      return ease(t / FOCUS_IN) * (1 - ease((t - OUT_AT) / FOCUS_OUT));
    }

    /** Sets the stage from the fragments of the slide, animated or at once. */
    sync(animate) {
      const stage = this.target();
      if (stage === this.stage) return;
      const first = this.stage < 0;
      // a structure is staged when its stage is reached from an earlier one
      for (const name of Object.keys(this.at)) {
        if (stage >= STAGES[name] && !(this.stage >= STAGES[name])) this.at[name] = animate && !first ? this.clock : -Infinity;
      }
      this.stage = stage;
      this.el.classList.toggle('marked', stage === STAGES.mark);
      const want = stage >= STAGES.rotating;
      // a forcing starts from the phase at which it changes the region least
      const from = this.ramp ? RAMP_START : START;
      if (stage === STAGES.elliptic && this.force.e < 0.01) this.f = this.f0 = from.f;
      if (stage === STAGES.bicircular && this.force.s < 0.01) this.sun = this.sun0 = from.sun;
      if (!animate || first) {
        this.force = this.forceTarget();
        if (!animate) [this.f, this.sun, this.f0, this.sun0] = [STILL.f, STILL.sun, STILL.f, STILL.sun];
        this.view = want ? { kind: 'rotating', target: TAU * Math.round(this.phi / TAU) } : { kind: 'inertial', psi: 0 };
        for (const k of Object.keys(this.op)) this.op[k] = this.opacityTarget(k);
        this.zoom = this.zoomTarget();
        this.mu = this.muTarget();
        this.focus = this.focusTarget();
      } else if (want !== this.rotating()) this.turn(want);
      this.render();
    }

    /** Draws the diagram still at its stage, with the two masses at the angle of a still. */
    still() {
      this.stop();
      this.phi = STILL_ANGLE;
      this.bodyTime = 0;
      this.stage = -1;
      this.sync(false);
    }

    /** Advances the clock by dt, in s, and draws. */
    tick(dt) {
      this.clock += dt;
      this.phi += this.omega * dt;
      this.bodyTime += dt;
      this.psi();
      const k = 1 - Math.exp(-dt / FADE);
      for (const name of Object.keys(this.op)) this.op[name] += (this.opacityTarget(name) - this.op[name]) * k;
      const kz = 1 - Math.exp(-dt / ZOOM_TIME);
      this.zoom += (this.zoomTarget() - this.zoom) * kz;
      this.mu += (this.muTarget() - this.mu) * kz;
      this.focus += (this.focusTarget() - this.focus) * (1 - Math.exp(-dt / FADE));
      // the true anomaly and the Sun advance while their forcing is drawn, at the rate of the primaries
      // times the pace reached after the turns since the forcing started
      const kf = 1 - Math.exp(-dt / FORCE_TIME), force = this.forceTarget();
      for (const name of ['e', 's']) {
        const gap = force[name] - this.force[name];
        this.force[name] += this.ramp && gap > 0 ? Math.min(gap, dt / this.ramp) : gap * kf;
      }
      const on = this.ramp ? 1 - 1e-9 : 1e-3;
      const pace = (turned) => 1 + (FAST.speed - 1) * ease((Math.abs(turned) / TAU - FAST.after) / FAST.over);
      if (this.force.e > on) this.f += this.omega * pace(this.f - this.f0) * dt;
      if (this.force.s > on) this.sun += SUN.rate * this.omega * pace(this.sun - this.sun0) * dt;
      this.render();
    }

    /** Starts the animation, while the slide is shown. */
    start() {
      if (this.raf) return;
      let last = null;
      const frame = (now) => {
        const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
        last = now;
        this.tick(dt);
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    }

    /** Stops the animation, and ends a turn of the view and the fades at once. */
    stop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.view.kind === 'turn') this.view = this.view.then;
      if (this.view.kind === 'inertial') this.view.psi = 0;
      for (const k of Object.keys(this.op)) this.op[k] = this.opacityTarget(k);
      for (const k of Object.keys(this.at)) this.at[k] = -Infinity;
      this.zoom = this.zoomTarget();
      this.mu = this.muTarget();
      this.focus = 0;
      this.force = this.forceTarget();
      // a forcing shown again runs at the rate of the primaries again, from where it stopped
      this.f0 = this.f;
      this.sun0 = this.sun;
      this.render();
    }

    /**
     * Starts from the opacities op of the diagram of the slide before, at its stage, when both show the
     * structures. A structure that this diagram does not show is hidden at once, and the manifolds are
     * shown at once, hence they are not drawn at a changing opacity in the Magic Move between the two
     * slides. In the editor, a slide is opened at its last step, thus the diagram before may show a
     * dial that is absent here.
     */
    carry({ stage, op }) {
      if (stage < STAGES.equilibria || this.stage < STAGES.equilibria) return;
      for (const k of Object.keys(this.op)) if (k !== 'manifolds' && this.opacityTarget(k)) this.op[k] = op[k];
    }

    // places the label name at (x, y), nondimensional, centered on the point or, with anchor right,
    // with its right edge on it, or with anchor top, with the middle of its top edge on it
    place(name, x, y, opacity, anchor = 'center') {
      const l = this.labels[name];
      if (!l) return;
      const shift = { right: '-100%, -50%', top: '-50%, 0' }[anchor] ?? '-50%, -50%';
      l.style.transform = `translate(${(this.ox + this.s * x).toFixed(1)}px, ${(this.oy - this.s * y).toFixed(1)}px) translate(${shift})`;
      l.style.opacity = opacity.toFixed(3);
    }

    spin(alpha) {
      if (!this.rotor) {
        const svg = this.root.ownerSVGElement;
        this.rotor = svg.cloneNode(false);
        Object.assign(this.rotor.style, {
          position: 'absolute', inset: '0', willChange: 'transform',
          transformOrigin: `${this.cx}px ${this.cy}px`,
        });
        const plane = this.root.cloneNode(false);
        this.line.removeAttribute('transform');
        this.rotatingAxes.removeAttribute('transform');
        plane.append(this.g.rotating, this.g.masses);
        this.rotor.append(plane);
        svg.after(this.rotor);
      }
      this.rotor.style.transform = `rotate(${-alpha}rad)`;
      this.place('m1', ...rot(alpha, -this.mu - 0.15, 0.1), 1);
      this.place('m2', ...rot(alpha, 1 - this.mu + 0.12, 0.11), 1);
      this.place('x', ...rot(alpha, AXIS + 0.09, 0), this.op.rotating);
      this.place('y', ...rot(alpha, 0, AXIS + 0.09), this.op.rotating);
    }

    render() {
      const mu = this.mu, op = this.op;
      const [psi] = this.psi();
      const alpha = this.phi - psi;
      const steady = this.raf && this.view.kind === 'inertial' && this.stage <= STAGES.units &&
        Math.abs(mu - this.muTarget()) < 1e-6 && Math.abs(this.zoom - 1) < 1e-6 && this.focus < 1e-6 &&
        Object.keys(op).every(name => Math.abs(op[name] - this.opacityTarget(name)) < 0.0005);
      if (this.rotor) {
        if (steady) return this.spin(alpha);
        this.g.coords.before(this.g.rotating);
        this.g.body.after(this.g.masses);
        this.rotor.remove();
        this.rotor = null;
      }
      // the view is scaled by s, in px per unit, and the barycenter is drawn at (ox, oy). as the view
      // zooms into the orbit, the point FOCUS is moved to the middle of the zone
      const s0 = this.unit * this.zoom, z = this.zoom * FOCUS_ZOOM ** this.focus, s = this.unit * z;
      const [fx, fy] = rot(alpha, ...FOCUS);
      this.s = s;
      this.ox = this.cx + s0 * fx * (1 - this.focus) - s * fx;
      this.oy = this.cy - s0 * fy * (1 - this.focus) + s * fy;
      this.root.setAttribute('transform', `translate(${this.ox.toFixed(2)} ${this.oy.toFixed(2)}) scale(${s.toFixed(3)} ${(-s).toFixed(3)})`);
      // the axes make way for the zoom, and the zone is seen through a soft lens while zoomed. the lens
      // closes to the ellipse within the zone at the start of the zoom, before the drawing outgrows it
      const axesOp = op.rotating * (1 - this.focus);
      const closed = Math.min(1, this.focus / 0.15);
      for (const name of ['paths', 'inertial', 'coords', 'body', 'equilibria', 'triangular', 'hill', 'anomaly', 'sun']) this.g[name].setAttribute('opacity', op[name].toFixed(3));
      this.path1.setAttribute('r', mu.toFixed(5));
      this.path2.setAttribute('r', (1 - mu).toFixed(5));
      this.m1.setAttribute('cx', (-mu).toFixed(5));
      this.m2.setAttribute('cx', (1 - mu).toFixed(5));
      this.m1.setAttribute('r', (R1 + (TRUE_R1 - R1) * this.focus).toFixed(5));
      this.m2.setAttribute('r', (R2 + (TRUE_R2 - R2) * this.focus).toFixed(5));
      this.g.rotating.setAttribute('opacity', axesOp.toFixed(3));
      const lens = this.focus > 0.002 ? `radial-gradient(closest-side, #000 ${(110 - 45 * closed).toFixed(1)}%, transparent ${(145 - 45 * closed).toFixed(1)}%)` : '';
      this.el.style.maskImage = this.el.style.webkitMaskImage = lens;
      // the axes keep their length on the slide as the view zooms, hence the label x clears L2
      const k = 1 / z;
      this.inertialAxes.setAttribute('transform', `rotate(${deg(-psi).toFixed(3)}) scale(${k.toFixed(4)})`);
      this.line.setAttribute('transform', `rotate(${deg(alpha).toFixed(3)})`);
      this.rotatingAxes.setAttribute('transform', `rotate(${deg(alpha).toFixed(3)}) scale(${k.toFixed(4)})`);
      for (const name of ['equilibria', 'triangular', 'hill']) this.g[name].setAttribute('transform', `rotate(${deg(alpha).toFixed(3)})`);
      if (this.structures) this.stageStructures(alpha, s);
      this.forcing(alpha);

      // the labels of the two masses turn with them
      const m1 = rot(alpha, -mu, 0), m2 = rot(alpha, 1 - mu, 0);
      // the labels of the two masses keep their offsets on the slide as the view zooms into the orbit
      const kf = s0 / s;
      this.place('m1', ...rot(alpha, -mu - 0.15 * kf, 0.1 * kf), 1);
      this.place('m2', ...rot(alpha, 1 - mu + 0.12 * kf, 0.11 * kf), 1);
      const [ix, iy] = rot(-psi, k * (AXIS + 0.1), 0), [jx, jy] = rot(-psi, 0, k * (AXIS + 0.1));
      this.place('X', ix, iy, op.inertial);
      this.place('Y', jx, jy, op.inertial);
      this.place('x', ...rot(alpha, k * (AXIS + 0.09), 0), axesOp);
      this.place('y', ...rot(alpha, 0, k * (AXIS + 0.09)), axesOp);

      // the coordinates of the two masses below them. the label of the primary is set at the lower
      // left, clear of the y axis, with a leader line to the primary
      const c1 = [m1[0] - 0.13, m1[1] - 0.17];
      this.place('c1', c1[0], c1[1], op.coords, 'right');
      this.leader.setAttribute('x1', m1[0] - R1 * 0.75);
      this.leader.setAttribute('y1', m1[1] - R1 * 0.75);
      this.leader.setAttribute('x2', c1[0] + 0.005);
      this.leader.setAttribute('y2', c1[1] + 0.03);
      this.place('c2', m2[0], m2[1] - 0.17, op.coords);

      // the third body on its loop, and the segments rho_1 and rho_2 from the two masses to it
      const w = (TAU * this.bodyTime) / BODY.period;
      const b = [BODY.x + BODY.ax * Math.sin(w), BODY.y + (BODY.ay * Math.sin(2 * w)) / 2 + (BODY.ay * (1 - Math.cos(w))) / 2];
      this.body.setAttribute('cx', b[0]);
      this.body.setAttribute('cy', b[1]);
      const centroid = [(m1[0] + m2[0] + b[0]) / 3, (m1[1] + m2[1] + b[1]) / 3];
      for (const [seg, m, r, name] of [[this.seg1, m1, R1, 'rho1'], [this.seg2, m2, R2, 'rho2']]) {
        const len = Math.hypot(b[0] - m[0], b[1] - m[1]);
        const [ex2, ey2] = [(b[0] - m[0]) / len, (b[1] - m[1]) / len];
        seg.setAttribute('x1', m[0] + ex2 * (r + 0.012));
        seg.setAttribute('y1', m[1] + ey2 * (r + 0.012));
        seg.setAttribute('x2', b[0] - ex2 * (RB + 0.012));
        seg.setAttribute('y2', b[1] - ey2 * (RB + 0.012));
        // the label is set inside the triangle of the three bodies, off the middle of its segment,
        // since outside it the label of rho_1 would sit on the y axis
        const mid = [(m[0] + b[0]) / 2, (m[1] + b[1]) / 2];
        let [nx, ny] = [-ey2, ex2];
        if (nx * (centroid[0] - mid[0]) + ny * (centroid[1] - mid[1]) < 0) [nx, ny] = [-nx, -ny];
        this.place(name, mid[0] + 0.08 * nx, mid[1] + 0.08 * ny, op.body);
      }
      this.place('m', b[0], b[1] + 0.1, op.body);
      if (this.manifolds) this.draw(alpha);
      if (steady) this.spin(alpha);
    }

    // the libration points and Hill's region, with the view scaled by s. the labels and the crosses of
    // the points keep their offsets and sizes on the slide as the view zooms, and the hatching keeps its
    // spacing. the iris eases out as the iris of a plot region of the theme
    stageStructures(alpha, s) {
      const k = (this.unit * ZOOM) / s;
      STRUCTURES.L.forEach(([px, py], i) => {
        const [x, y] = L_LABELS[i];
        this.place(`L${i + 1}`, ...rot(alpha, px + (x - px) * k, py + (y - py) * k), i < 3 ? this.op.equilibria : this.op.triangular);
        this.crosses[i].setAttribute('transform', `translate(${px} ${py}) scale(${k.toFixed(4)})`);
      });
      this.pattern.setAttribute('patternTransform', `rotate(45) scale(${k.toFixed(4)})`);
      const t = this.clock - this.at.integral;
      for (const ring of this.rings) {
        ring.style.strokeDashoffset = (1 - ease(t / TRACE)).toFixed(4);
        ring.style.strokeWidth = (3 / s).toFixed(5);
      }
      // before the stage hill, the hatching and the realm are hidden
      const u = this.stage >= STAGES.hill ? this.clock - this.at.hill : -1;
      this.hatching.setAttribute('opacity', ease(u / IRIS).toFixed(3));
      const v = Math.min(1, Math.max(0, u / IRIS));
      this.iris.setAttribute('r', (IRIS_RADIUS * (1 - (1 - v) ** 3)).toFixed(4));
    }

    // the two dials, the arrow to the Sun, and the instantaneous Hill's region of a forced model, which
    // is contoured again only when it has changed
    forcing(alpha) {
      const f = ((this.f % TAU) + TAU) % TAU, { a, mu: dm, arc } = DIAL, { x: dx, y: dy, k } = this.dial;
      // the ellipses of the dial take the eccentricity of the dial in proportion to the forcing
      const de = DIAL.e * Math.min(1, this.force.e);
      if (de !== this.eccentricity) {
        this.eccentricity = de;
        const flat = Math.sqrt(1 - de * de);
        [[1 - dm, -1], [dm, 1]].forEach(([m, side], i) => {
          for (const [name, v] of [['cx', side * m * a * de], ['rx', m * a], ['ry', m * a * flat]]) this.ellipses[i].setAttribute(name, v.toFixed(4));
        });
        this.periapsis.setAttribute('x2', ((1 - dm) * a * (1 - de)).toFixed(4));
      }
      // the secondary is at the true anomaly and the primary opposite to it, at the distances from the
      // barycenter that share the distance r between the two by the mass ratio of the dial
      const r = (a * (1 - de * de)) / (1 + de * Math.cos(f));
      const [mx, my] = rot(f, (1 - dm) * r, 0), [ex, ey] = rot(f, -dm * r, 0), [ax, ay] = rot(f, arc, 0);
      for (const [name, v] of [['x1', ex], ['y1', ey], ['x2', mx], ['y2', my]]) this.hand.setAttribute(name, v.toFixed(4));
      for (const [body, x, y] of [[this.earth, ex, ey], [this.moon, mx, my]]) {
        body.setAttribute('cx', x.toFixed(4));
        body.setAttribute('cy', y.toFixed(4));
      }
      this.arc.setAttribute('d', `M${arc} 0A${arc} ${arc} 0 ${f > Math.PI ? 1 : 0} 1 ${ax.toFixed(4)} ${ay.toFixed(4)}`);
      // the Sun on its circle at the angle theta_S, with the arc of the angle from the x axis. the Sun
      // grows from a point in proportion to the forcing, as the ellipses of the first dial do
      const ts = ((this.sun % TAU) + TAU) % TAU, { r: sr, arc: sa } = SUN_DIAL;
      this.sunDisc.setAttribute('r', ((SUN_R / k) * Math.min(1, this.force.s)).toFixed(4));
      const [ux, uy] = rot(ts, sr, 0), [vx, vy] = rot(ts, sa, 0);
      this.sunHand.setAttribute('x2', ux.toFixed(4));
      this.sunHand.setAttribute('y2', uy.toFixed(4));
      this.sunDisc.setAttribute('cx', ux.toFixed(4));
      this.sunDisc.setAttribute('cy', uy.toFixed(4));
      this.sunArc.setAttribute('d', `M${sa} 0A${sa} ${sa} 0 ${ts > Math.PI ? 1 : 0} 1 ${vx.toFixed(4)} ${vy.toFixed(4)}`);
      // the labels of the two angles are set at one place clear of both dials, and the notes of the two
      // dials at one place under the circle of the Sun, which is also under the ellipses of the first dial
      const [lx, ly] = DIAL.label;
      this.place('theta', dx + lx * k, dy + ly * k, this.op.anomaly);
      this.place('thetaS', dx + lx * k, dy + ly * k, this.op.sun);
      this.place('drawn', dx + SUN_DIAL.x * k, dy - (sr + SUN_DIAL.note) * k, this.op.sun, 'top');
      this.place('drawn-e', dx + SUN_DIAL.x * k, dy - (sr + SUN_DIAL.note) * k, this.op.anomaly, 'top');
      const to = alpha + this.sun;
      this.sunward.setAttribute('transform', `rotate(${deg(to).toFixed(3)})`);
      this.place('sun', ...rot(to, (SUNWARD[0] + SUNWARD[1]) / 2, 0.19), this.op.sun);
      if (!this.structures) return;
      // the two strengths add up to 1 while one forcing is exchanged for the other
      const { e, s } = this.force, strength = Math.min(1, e + s), on = strength > 1e-3;
      this.realm.setAttribute('opacity', (1 - strength).toFixed(3));
      this.edge.setAttribute('opacity', strength.toFixed(3));
      const key = on ? [e, this.f, s, this.sun].join() : '';
      if (key === this.drawn) return;
      this.drawn = key;
      const d = on ? pathOf(region(STRUCTURES.mu, STRUCTURES.C, e, this.f, s, this.sun)) : STRUCTURES.rings.join(' ');
      this.hatching.setAttribute('d', d);
      this.edge.setAttribute('d', on ? d : '');
    }

    // fits the canvas of the manifolds to the zone, at the pixels of the screen, or at three times the
    // size of the zone for print. the scale of the zone is the one of the slide times its own scale
    // property, without the transform of a Magic Move, which would resize and redraw the canvas at
    // each frame of the move. the size, the scale property, and the colors of the zone are read once
    // per value of looks, since the page is laid out again at each such read, and a layout of the
    // editor with its thumbnails is slow
    fit() {
      if (this.look?.at !== looks) {
        const css = getComputedStyle(this.el), W = this.el.offsetWidth, H = this.el.offsetHeight;
        if (!W || !H) return false;
        const colors = { text: css.getPropertyValue('--text'), orange: css.getPropertyValue('--accent'), violet: css.getPropertyValue('--violet') };
        this.look = { at: looks, W, H, own: parseFloat(css.scale) || 1, colors };
      }
      const { W, H, own } = this.look;
      const r = window.Reveal?.isPrintView?.() ? 3 : (window.Reveal?.getScale?.() ?? 1) * own * (window.devicePixelRatio || 1);
      if (!(r > 0)) return false;
      if (Math.abs(r - this.ratio) > 1e-3) {
        this.ratio = r;
        this.canvas.width = Math.round(W * r);
        this.canvas.height = Math.round(H * r);
        this.traced = '';
      }
      return true;
    }

    // draws the orbit and its manifolds as far as they are traced, in the pens of a backdrop of the
    // theme. the drawing is skipped while nothing in it has changed
    draw(alpha) {
      const o = this.op.manifolds;
      this.canvas.style.opacity = o.toFixed(3);
      if (o < 0.002 || !this.fit()) return;
      const t = this.clock - this.at.manifolds;
      const orbit = Math.min(1, Math.max(0, (t - ORBIT_AT) / ORBIT_SECONDS));
      const flown = Math.min(this.manifolds.T, Math.max(0, (t - ORBIT_AT - ORBIT_SECONDS) / RATE));
      const { colors } = this.look;
      const key = [this.ratio, this.ox, this.oy, this.s, alpha, orbit, flown, colors.text, colors.orange].join();
      if (key === this.traced) return;
      this.traced = key;
      const r = this.ratio, c = Math.cos(alpha), sn = Math.sin(alpha);
      const A = r * this.ox, B = r * this.oy, S = r * this.s;
      const ctx = this.canvas.getContext('2d');
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      const lw = Math.max(1, 0.7 * r);
      // strokes the points a to b of p, and the fraction g of the segment that follows b
      const part = (p, a, b, g) => {
        ctx.beginPath();
        for (let i = a; i <= b; i++) {
          const x = p[2 * i], y = p[2 * i + 1];
          ctx[i === a ? 'moveTo' : 'lineTo'](A + S * (c * x - sn * y), B - S * (sn * x + c * y));
        }
        if (g > 0 && 2 * b + 3 < p.length) {
          const x = p[2 * b] + g * (p[2 * b + 2] - p[2 * b]), y = p[2 * b + 1] + g * (p[2 * b + 3] - p[2 * b + 1]);
          ctx.lineTo(A + S * (c * x - sn * y), B - S * (sn * x + c * y));
        }
        ctx.stroke();
      };
      const M = this.manifolds;
      if (flown > 0) {
        ctx.lineWidth = MANIFOLD.weight * lw;
        for (const f of M.families) {
          const ts = f.t;
          let j = 0;
          while (j < ts.length - 1 && ts[j + 1] <= flown) j++;
          const g = j < ts.length - 1 ? (flown - ts[j]) / (ts[j + 1] - ts[j]) : 0;
          ctx.strokeStyle = colors[f.tone];
          ctx.globalAlpha = MANIFOLD.alpha;
          // up to its fade a trajectory is stroked in one path, and beyond it in bands of falling opacity
          let a = Math.min(f.bands[0], j);
          if (a === j) {
            part(f.p, 0, j, g);
            continue;
          }
          if (a > 0) part(f.p, 0, a, 0);
          for (let b = 0; b < FADE_BANDS && a < j; b++) {
            const e = b === FADE_BANDS - 1 ? j : Math.min(f.bands[b + 1], j);
            if (e > a) {
              ctx.globalAlpha = MANIFOLD.alpha * (1 - (b + 0.5) / FADE_BANDS) ** 2;
              part(f.p, a, e, e === j ? g : 0);
            }
            a = e;
          }
        }
      }
      // the orbit is drawn over its manifolds
      if (orbit > 0) {
        ctx.strokeStyle = colors.text;
        ctx.globalAlpha = ORBIT.alpha;
        ctx.lineWidth = ORBIT.weight * lw;
        const u = orbit * (M.orbit.length / 2 - 1), j = Math.floor(u), g = u - j;
        part(M.orbit, 0, j, g);
        const dot = 1 - Math.min(1, flown / DOT_FADE);
        if (dot > 0) {
          const p = M.orbit, k = Math.min(j + 1, p.length / 2 - 1);
          const x = p[2 * j] + g * (p[2 * k] - p[2 * j]), y = p[2 * j + 1] + g * (p[2 * k + 1] - p[2 * j + 1]);
          ctx.fillStyle = colors.text;
          ctx.globalAlpha = dot;
          ctx.beginPath();
          ctx.arc(A + S * (c * x - sn * y), B - S * (sn * x + c * y), ORBIT.dot * lw, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // the orbit and the manifolds of figures/cr3bp-manifolds.js, with the points at which the bands of the
  // fade of each manifold begin, or null without the file
  function prepare(data) {
    if (!data) return null;
    let T = 0;
    const families = data.families.map(({ tone, p, t }) => {
      const n = t.length, at = t[0] + MANIFOLD.fade, span = t[n - 1] - at;
      const bands = new Uint32Array(FADE_BANDS).fill(n - 1);
      if (span > 0) {
        let a = 0;
        for (let b = 0; b < FADE_BANDS; b++) {
          const until = at + (b * span) / FADE_BANDS;
          while (a < n - 1 && t[a + 1] <= until) a++;
          bands[b] = a;
        }
      }
      T = Math.max(T, t[n - 1]);
      return { tone, p: Float32Array.from(p), t: Float32Array.from(t), bands };
    });
    return { orbit: Float32Array.from(data.orbit), families, T };
  }

  let hatches = 0;
  // the count of the flips of the mode and the resizes of the deck. at each, the size and the colors
  // of the zone of a diagram are read again
  let looks = 0;
  const made = new WeakMap();
  const diagram = (el) => {
    let d = made.get(el);
    if (!d) made.set(el, (d = new Diagram(el)));
    return d;
  };
  const within = (slide) => (slide ? [...slide.querySelectorAll('.cr3bp-frame')].map(diagram) : []);

  function show(slide, before) {
    for (const d of within(slide)) {
      if (still()) d.still();
      else {
        d.sync(false);
        if (before) d.carry(before);
        d.start();
      }
    }
  }

  function ready(slide) {
    if (window.Reveal.isPrintView?.()) return;
    addStyle();
    // every diagram is drawn at its stage, so that a slide is not empty in the overview of reveal.js
    for (const el of document.querySelectorAll('.cr3bp-frame')) diagram(el).still();
    show(slide);
  }

  const deck = window.Reveal;
  deck.on('ready', (ev) => ready(ev.currentSlide));
  deck.on('slidechanged', (ev) => {
    // the opacities are read before stop ends the fades of the slide before
    const before = within(ev.previousSlide);
    const from = before[0] && { stage: before[0].stage, op: { ...before[0].op } };
    for (const d of before) d.stop();
    show(ev.currentSlide, from);
  });
  const step = () => {
    for (const d of within(deck.getCurrentSlide())) d.sync(!still());
  };
  deck.on('resize', () => looks++);
  document.addEventListener('beeson:theme', () => {
    looks++;
    for (const d of within(deck.getCurrentSlide())) d.render();
  });
  deck.on('fragmentshown', step);
  deck.on('fragmenthidden', step);
  // in the print view, reveal.js clones a slide for each of its steps, and each clone is drawn still
  // at the stage of its own fragments
  deck.on('pdf-ready', () => {
    addStyle();
    for (const el of document.querySelectorAll('.cr3bp-frame')) {
      const d = new Diagram(el);
      made.set(el, d);
      d.still();
    }
  });
  if (deck.isReady()) ready(deck.getCurrentSlide());

  // read in demos/cr3bp-frame/shots.mjs, which steps a diagram frame by frame
  window.Cr3bpFrame = { diagram, hill: { STRUCTURES, ECCENTRICITY, SUN, START, STILL, margin, region } };
})();
