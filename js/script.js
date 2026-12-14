$(document).ready(function() {

    $('#bt1').click(function() {
        window.location.href = 'index.html';
    });
    $('#bt2').click(function() {
        window.location.href = 'yo.html';
    });
    $('#bt3').click(function() {
        window.location.href = 'dm.html';
    });
    $('#bt4').click(function() {
        window.location.href = 'stuff.html';
    });
   
    // HOME: clic (o toque en móvil) en la caja de un proyecto lo abre.
    // No se abre si el toque viene de los cuadraditos o si la home se está desplazando
    var ignoreProjectTapUntil = 0;
    $('.project').click(function(){
        if (Date.now() < ignoreProjectTapUntil) return;
        if ($('body').hasClass('in-project')) return;
        openProject($(this).data('project'));
    });

    // ---------- HOME EN MÓVIL: cuadraditos de navegación ----------
    // Un cuadradito por proyecto (se generan solos). Un toque lleva a ese proyecto con desplazamiento suave;
    // manteniendo pulsado y arrastrando sobre ellos se pasa de caja en caja al momento
    (function projectDots() {
        var gallery = document.getElementById('gallery');
        var dotsBox = document.getElementById('projectDots');
        if (!gallery || !dotsBox) return;
        var boxes = Array.prototype.slice.call(gallery.querySelectorAll('.project'));
        boxes.forEach(function() {
            var d = document.createElement('div');
            d.className = 'dot';
            dotsBox.appendChild(d);
        });
        var dots = Array.prototype.slice.call(dotsBox.children);

        function goTo(i, smooth) {
            boxes[i].scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
            setActive(i);
        }
        function setActive(i) {
            dots.forEach(function(d, k) { d.classList.toggle('active', k === i); });
        }
        // Caja más cercana al centro de la pantalla
        function currentIndex() {
            var mid = gallery.getBoundingClientRect().top + gallery.clientHeight / 2, best = 0, bestDist = Infinity;
            boxes.forEach(function(b, k) {
                var r = b.getBoundingClientRect(), dist = Math.abs(r.top + r.height / 2 - mid);
                if (dist < bestDist) { bestDist = dist; best = k; }
            });
            return best;
        }
        // Cuadradito más cercano al dedo (en vertical)
        function dotAt(y) {
            var best = 0, bestDist = Infinity;
            dots.forEach(function(d, k) {
                var r = d.getBoundingClientRect(), dist = Math.abs(r.top + r.height / 2 - y);
                if (dist < bestDist) { bestDist = dist; best = k; }
            });
            return best;
        }

        var ticking = false, dragging = false;
        // Bloquea los toques en las cajas durante un instante tras tocar los cuadraditos
        // y mientras la home se desplaza (incluido el desplazamiento suave hasta el proyecto elegido)
        function blockProjectTaps(ms) {
            ignoreProjectTapUntil = Math.max(ignoreProjectTapUntil, Date.now() + ms);
        }
        gallery.addEventListener('scroll', function() { blockProjectTaps(150); }, { passive: true });
        // Los toques sobre los cuadraditos no llegan nunca a la caja de debajo
        dotsBox.addEventListener('click', function(e) { e.stopPropagation(); e.preventDefault(); });
        gallery.addEventListener('scroll', function() {
            if (dragging || ticking) return;
            ticking = true;
            requestAnimationFrame(function() { setActive(currentIndex()); ticking = false; });
        });
        setActive(0);

        var startY = 0, moved = false, lastIdx = -1;
        dotsBox.addEventListener('pointerdown', function(e) {
            blockProjectTaps(700);
            dotsBox.setPointerCapture(e.pointerId);
            dragging = true; moved = false; startY = e.clientY; lastIdx = -1;
        });
        dotsBox.addEventListener('pointermove', function(e) {
            if (!dragging) return;
            if (!moved && Math.abs(e.clientY - startY) < 4) return;
            moved = true;
            var i = dotAt(e.clientY);
            if (i !== lastIdx) { lastIdx = i; goTo(i, false); }   // arrastrando: salta al momento
        });
        function endDrag(e) {
            blockProjectTaps(700);
            if (!dragging) return;
            dragging = false;
            if (!moved) goTo(dotAt(e.clientY), true);          // toque: desplazamiento suave
        }
        dotsBox.addEventListener('pointerup', endDrag);
        dotsBox.addEventListener('pointercancel', function() { dragging = false; });
    })();

    
    // Evento scroll para ajustar la visibilidad del HomekeepScroll (solo móvil)
    $("#gallery").on('scroll', function() {
        console.log("scroleo");
        
        if ($(this).scrollTop() > 30) {
            $('#HomekeepScroll').addClass('hidden');
        } else {
            $('#HomekeepScroll').removeClass('hidden');
        }

    });
    

    // Efecto hover imágenes stuff
    $(".bt").on("mouseover", function () {
        $(".bt").addClass("big-hover");
    });

    $(".bt").on("mouseleave", function () {
        $(".bt").removeClass("big-hover");
    });

    // hover bt principales
    $(".stuff img").on("mouseover", function () {
        $(".stuff img").not(this).addClass("blurred");
        $(".text-thing").addClass("blurred");
    });

    $(".stuff img").on("mouseleave", function () {
        $(".stuff img").removeClass("blurred");
        $(".text-thing").removeClass("blurred");
    });


    // ---------- PROYECTOS ----------
    // Orden de navegación: el mismo que la grid de la home, en bucle
    var projects = $('.project').map(function() {
        return $(this).data('project');
    }).get();
    var currentIndex = 0;

    // Pone en una flecha (#prevProject o #nextProject) el logo del proyecto al que lleva.
    // El color (gris claro) y el tamaño vienen de styles.css
    function setNavLogo($nav, project) {
        var $logo = $('.project[data-project="' + project + '"] .project-logo');
        $nav.data('project', project);
        $nav.find('img').attr('src', $logo.attr('src'));
    }

    var $overlay = $('#projectOverlay');
    var FADE_MS = 400;   // tiempo para que se desvanezca la portada y se vea un instante el index (0.3s de fundido + pausa)
    var SLIDE_MS = 600;  // lo que tarda la tarjeta en subir (igual que la transición de #projectOverlay en styles.css)
    var SWITCH_MS = 400; // fundido al cambiar de proyecto (igual que la transición de #projectCard .showProject en styles.css)
    var CLOSE_MS = 400;  // lo que tarda la tarjeta en disolverse al pulsar GO BACK (igual que #projectOverlay.closing)
    var switching = false;

    // Cambio de proyecto desde los logos de navegación, con fundido:
    // se desvanece el contenido actual y los logos, la tarjeta vuelve arriba sin que se vea
    // el salto, se cambia el contenido y aparece el nuevo
    function switchProject(project) {
        if (switching) return;
        switching = true;
        var $card = $('#projectCard');
        $card.addClass('fading');
        $('#prevProject, #nextProject').removeClass('project-arrow');  // se ocultan con su propio fundido
        $('#keepScroll').addClass('hidden');

        setTimeout(function() {
            showProject(project);              // con el contenido invisible: vuelve arriba y cambia el proyecto
            $card[0].offsetHeight;             // aplica el cambio antes de empezar a aparecer
            $card.removeClass('fading');
            setTimeout(function() { switching = false; }, SWITCH_MS);
        }, SWITCH_MS);
    }

    // Abre la tarjeta desde la home: se desvanece la portada, se ve un instante el index
    // y la tarjeta sube desde el borde inferior
    function openProject(project) {
        var isDesktop = $(window).width() > 768;
        $('body').addClass('in-project');
        $('#HomekeepScroll').css('opacity', 0);
        clearHomeHover();

        // El "(scroll down)" aparece cuando la tarjeta ha llegado; hasta entonces, oculto sin fundido
        var ks = document.getElementById('keepScroll');
        if (ks) ks.style.transition = 'none';
        showProject(project);                     // prepara el contenido mientras la tarjeta está fuera de la pantalla
        $('#keepScroll').addClass('hidden');
        if (ks) { ks.offsetHeight; ks.style.transition = ''; }

        setTimeout(function() {
            $overlay.addClass('open');
            $('body').addClass('index-hidden');      // el index se desvanece mientras sube la tarjeta
            setTimeout(function() {
                updateProjectScroll();
                refreshCursorTone();
                $('#goBack').addClass('visible');   // aparece cuando la tarjeta ha llegado
            }, SLIDE_MS);
        }, isDesktop ? FADE_MS : 0);
    }

    // GO BACK: la tarjeta se disuelve y vuelve el index tal cual estaba.
    // Con los gestos de móvil (how = 'down', 'left' o 'right') no se disuelve: la tarjeta sale de la pantalla
    // en esa dirección (GO BACK ya ha bajado fuera de la pantalla al empezar el gesto) y, cuando ya no se ve,
    // se desactiva
    var SWIPE_OUT_MS = 350;  // lo que tarda la tarjeta en salir de la pantalla tras soltar el gesto
    function closeProject(how) {
        if (!$('body').hasClass('in-project') || $overlay.is('.closing, .leaving')) return;
        var o = $overlay[0], gb = $('#goBack')[0], doneMs = CLOSE_MS;
        $('#prevProject, #nextProject').removeClass('project-arrow');
        $('#keepScroll').addClass('hidden');
        if (how) {
            o.style.transition = 'transform ' + SWIPE_OUT_MS + 'ms cubic-bezier(0.25, 0.8, 0.4, 1)';
            o.style.transform = how === 'down' ? 'translateY(100%)'
                              : 'translateX(' + (how === 'left' ? '-' : '') + '100%)';
            $overlay.addClass('leaving');
            doneMs = SWIPE_OUT_MS;
            ignoreProjectTapUntil = Date.now() + SWIPE_OUT_MS + 300;  // que el gesto no abra una caja de la home
        } else {
            $('#goBack').removeClass('visible');
            $overlay.addClass('closing');
        }
        $('body').removeClass('index-hidden card-dragging');  // el index vuelve mientras la tarjeta se va

        setTimeout(function() {
            // Devuelve la tarjeta abajo, sin transición (ya no se ve), lista para la próxima vez
            stopSmoothScroll();
            $overlay.addClass('reset').removeClass('open closing leaving');
            o.style.transition = '';
            o.style.transform = '';
            if (how) {
                // GO BACK se desactiva de golpe, ya fuera de la pantalla
                gb.style.transition = 'none';
                $('#goBack').removeClass('visible');
                gb.style.transform = '';
                gb.offsetHeight;
                gb.style.transition = '';
                var ksEl = document.getElementById('keepScroll');   // "(scroll down)" vuelve a su sitio para la próxima vez
                if (ksEl) { ksEl.style.transition = ''; ksEl.style.transform = ''; }
            }
            o.offsetHeight;
            $overlay.removeClass('reset').scrollTop(0);

            $('body').removeClass('in-project');
            $('.bt').removeClass('w');
            $('.showProject').hide();
            $('#prevProject, #nextProject, #keepScroll').hide();
            $('#HomekeepScroll').css('opacity', '');
            $('#goBack').removeClass('pressed');
            refreshCursorTone();
        }, doneMs);
    }

    // GO BACK: en escritorio cierra al momento; en móvil primero se ve el relleno claro de la pulsación
    var PRESS_MS = 200;  // lo que se ve el relleno antes de que la tarjeta empiece a disolverse
    function isMobile() { return $(window).width() <= 768; }
    $('#goBack')
        .on('pointerdown', function() { if (isMobile()) $(this).addClass('pressed'); })
        .on('pointercancel', function() {           // p. ej. si el dedo se convierte en scroll
            if ($('#projectOverlay').hasClass('closing')) return;
            $(this).removeClass('pressed');
        })
        .on('click', function() {
            if (!isMobile()) { closeProject(); return; }
            $(this).addClass('pressed');
            setTimeout(closeProject, PRESS_MS);
        });

    // ---------- MÓVIL: cerrar la tarjeta con gestos (además de GO BACK) ----------
    // - Deslizar hacia abajo: solo si el proyecto está arriba del todo al empezar a tocar
    // - Deslizar hacia un lado: desde cualquier punto del proyecto
    // Para no cerrar nada sin querer al hacer scroll:
    //   · el gesto se decide en los primeros píxeles: si el dedo va en vertical, es scroll y no se toca
    //   · el lateral tiene que ser claramente lateral (más horizontal que vertical, ver SIDE_RATIO)
    //   · hay que soltar pasado un recorrido mínimo, o con un golpe rápido; si no, la tarjeta vuelve a su sitio
    //   · no se usan los bordes de la pantalla, que en el iPhone son el gesto de "atrás" del navegador
    (function cardGestures() {
        var o = $overlay[0];
        if (!o) return;
        var LOCK = 10;            // píxeles que se mueve el dedo antes de decidir qué gesto es
        var SIDE_RATIO = 1.6;     // el lateral tiene que ser 1,6 veces más horizontal que vertical
        var CLOSE_DOWN = 120;     // recorrido hacia abajo para cerrar al soltar (px)
        var CLOSE_SIDE = 0.3;     // recorrido lateral para cerrar al soltar (proporción del ancho de pantalla)
        var FLICK = 0.5;          // velocidad de un golpe rápido que cierra aunque el recorrido sea corto (px/ms)
        var EDGE = 24;            // franja de los bordes izquierdo y derecho que se deja al navegador (px)

        var gb = document.getElementById('goBack');
        var ks = document.getElementById('keepScroll');
        var tracking = false, mode = null, startX, startY, startTop, dx, dy, samples;

        function enabled() {
            return isMobile() && $('#goBack').hasClass('visible') && !$overlay.is('.closing, .leaving');
        }
        // Mientras se arrastra, el index asoma por detrás poco a poco
        function setReveal(p) {
            document.body.style.setProperty('--reveal', Math.min(1, Math.max(0, p)).toFixed(3));
        }
        // Velocidad de los últimos ~100 ms del gesto
        function velocity() {
            var last = samples[samples.length - 1], first = samples[0];
            for (var i = samples.length - 1; i >= 0; i--) {
                if (last.t - samples[i].t > 100) break;
                first = samples[i];
            }
            var dt = Math.max(1, last.t - first.t);
            return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
        }
        // GO BACK y "(scroll down)" bajan hasta salir de la pantalla (sin desvanecerse) al empezar a arrastrar
        function hideGoBack() {
            var off = window.innerHeight - gb.getBoundingClientRect().top + 10;
            gb.style.transition = 'transform 0.25s ease-in';
            gb.style.transform = 'translate(-50%, ' + Math.round(off) + 'px)';
            if (ks) {
                var offK = window.innerHeight - ks.getBoundingClientRect().top + 10;
                ks.style.transition = 'transform 0.25s ease-in, opacity 0.5s ease-in-out';
                ks.style.transform = 'translate(-50%, ' + Math.round(offK) + 'px)';
            }
        }
        // La tarjeta y GO BACK vuelven a su sitio
        function springBack() {
            o.style.transition = gb.style.transition = 'transform 0.3s ease';
            o.style.transform = gb.style.transform = '';
            if (ks) {
                ks.style.transition = 'transform 0.3s ease, opacity 0.5s ease-in-out';
                ks.style.transform = '';
            }
            $('body').removeClass('card-dragging');
            setTimeout(function() {
                if (!$overlay.is('.closing, .leaving')) o.style.transition = gb.style.transition = '';
                if (ks) ks.style.transition = '';
            }, 300);
        }

        o.addEventListener('touchstart', function(e) {
            tracking = false;
            if (!enabled() || e.touches.length !== 1) return;
            var t = e.touches[0];
            tracking = true; mode = null; dx = dy = 0;
            startX = t.clientX; startY = t.clientY; startTop = o.scrollTop;
            samples = [{ x: t.clientX, y: t.clientY, t: Date.now() }];
        }, { passive: true });

        o.addEventListener('touchmove', function(e) {
            if (!tracking) return;
            if (e.touches.length !== 1) { tracking = false; if (mode) springBack(); return; }
            var t = e.touches[0];
            dx = t.clientX - startX; dy = t.clientY - startY;
            samples.push({ x: t.clientX, y: t.clientY, t: Date.now() });
            if (samples.length > 20) samples.shift();

            if (!mode) {
                var ax = Math.abs(dx), ay = Math.abs(dy);
                if (startTop <= 0 && o.scrollTop <= 0 && dy > 0 && ay >= ax) {
                    // Arriba del todo y el dedo baja: aquí el scroll no haría nada, así que se reserva para el gesto
                    if (e.cancelable) e.preventDefault();
                    if (dy < LOCK) return;
                    mode = 'down';
                } else if (ax > LOCK && ax > ay * SIDE_RATIO && o.scrollTop === startTop
                           && startX > EDGE && startX < window.innerWidth - EDGE) {
                    mode = 'side';
                } else {
                    if (ax > LOCK || ay > LOCK) tracking = false;   // es scroll normal: se deja en paz
                    return;
                }
                o.style.transition = 'none';
                hideGoBack();
                $('body').addClass('card-dragging');
            }

            if (e.cancelable) e.preventDefault();
            if (mode === 'down') {
                var y = Math.max(0, dy);
                o.style.transform = 'translateY(' + y + 'px)';
                setReveal(y / (window.innerHeight * 0.5));
            } else {
                o.style.transform = 'translateX(' + dx + 'px)';
                setReveal(Math.abs(dx) / (window.innerWidth * 0.6));
            }
        }, { passive: false });

        function end() {
            if (!tracking) return;
            tracking = false;
            if (!mode) return;
            var v = velocity();
            if (mode === 'down') {
                if (dy > CLOSE_DOWN || (v.y > FLICK && dy > 40)) closeProject('down');
                else springBack();
            } else {
                var ax = Math.abs(dx);
                var sameWay = (dx < 0 && v.x < 0) || (dx > 0 && v.x > 0);
                if (ax > window.innerWidth * CLOSE_SIDE || (sameWay && Math.abs(v.x) > FLICK && ax > 60)) {
                    closeProject(dx < 0 ? 'left' : 'right');
                } else springBack();
            }
        }
        o.addEventListener('touchend', end);
        o.addEventListener('touchcancel', function() {
            if (tracking && mode) springBack();
            tracking = false;
        });
    })();

    // Cambia el contenido de la tarjeta (también desde los logos de navegación) sin cerrarla
    function showProject(project) {
        var $target = $('.showProject').filter(function() {
            return $(this).data('project') === project;
        });
        if (!$target.length) return;

        // Solo se ve el proyecto elegido
        $('.showProject').hide();
        $target.css('display', 'flex');

        // Logos de navegación: anterior a la izquierda, siguiente a la derecha
        currentIndex = projects.indexOf(project);
        var n = projects.length;
        setNavLogo($('#prevProject'), projects[(currentIndex - 1 + n) % n]);
        setNavLogo($('#nextProject'), projects[(currentIndex + 1) % n]);
        $('#prevProject, #nextProject').css('display', 'flex');
        $('#keepScroll').show();

        // Al volver arriba, los logos de navegación se ocultan al instante (sin fundido),
        // para que no se vean desaparecer al entrar en el proyecto nuevo
        var $nav = $('#prevProject, #nextProject').addClass('instant');
        stopSmoothScroll();      // corta el deslizamiento suave que hubiera en marcha
        $overlay.scrollTop(0);
        updateProjectScroll();
        $nav[0].offsetHeight; // aplica el cambio ya, antes de recuperar la transición
        requestAnimationFrame(function() {
            $nav.removeClass('instant');
        });
    }

    // Al hacer scroll dentro de la tarjeta: los logos de navegación aparecen pasados 90px
    // y el "(scroll down)" se oculta pasados 30px. Se define una sola vez.
    function updateProjectScroll() {
        if (!$('body').hasClass('in-project')) return;
        var top = $overlay.scrollTop();
        $('#prevProject, #nextProject').toggleClass('project-arrow', top > 90);
        $('#keepScroll').toggleClass('hidden', top > 30);
    }
    $overlay.on('scroll', updateProjectScroll);

    // ---------- SCROLL SUAVE (todas las páginas, con ratón o trackpad) ----------
    // La rueda no da saltos: la página se desliza hasta su destino y frena poco a poco.
    // En móvil no actúa (allí no hay rueda): se mantiene el scroll del sistema
    var SMOOTH_EASE = 0.1;   // suavidad del frenado: más bajo = más suave y más largo (entre 0.05 y 0.2)
    var SMOOTH_SPEED = 1;    // cuánto avanza cada golpe de rueda: 1.5 = un 50 % más
    var smooth = { el: null, target: 0, current: 0, running: false, last: 0, raf: 0 };

    // Lo que se desplaza: la tarjeta si hay un proyecto abierto; si no, la página
    function smoothScroller() {
        return $('body').hasClass('in-project') ? $overlay[0] : document.scrollingElement;
    }
    function smoothMax(el) { return el.scrollHeight - el.clientHeight; }

    function smoothTick(now) {
        // Mismo ritmo en pantallas de 60 Hz y de 120 Hz
        var dt = Math.min(now - smooth.last, 100);
        smooth.last = now;
        var k = 1 - Math.pow(1 - SMOOTH_EASE, dt / 16.67);
        smooth.current += (smooth.target - smooth.current) * k;
        if (Math.abs(smooth.target - smooth.current) < 0.5) smooth.current = smooth.target;
        smooth.el.scrollTop = smooth.current;
        if (smooth.current !== smooth.target) smooth.raf = requestAnimationFrame(smoothTick);
        else smooth.running = false;
    }

    // Para el deslizamiento al momento (al cambiar de proyecto o cerrar la tarjeta)
    function stopSmoothScroll() {
        cancelAnimationFrame(smooth.raf);
        smooth.running = false;
        smooth.el = null;
    }

    window.addEventListener('wheel', function(e) {
        if (e.ctrlKey || $('body').hasClass('viewer-open')) return;   // zoom con el trackpad, o visor de stuff abierto
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;          // gestos de lado: los hace el sistema
        var el = smoothScroller();
        if (!el || smoothMax(el) <= 0) return;                        // si no hay nada que desplazar, no se toca
        e.preventDefault();

        // Parte de donde esté la página (por si se movió con el teclado o la barra)
        if (!smooth.running || smooth.el !== el) {
            smooth.el = el;
            smooth.current = smooth.target = el.scrollTop;
        }
        var d = e.deltaY;
        if (e.deltaMode === 1) d *= 40;                    // ratones que cuentan en líneas
        else if (e.deltaMode === 2) d *= el.clientHeight;  // o en páginas
        smooth.target = Math.max(0, Math.min(smoothMax(el), smooth.target + d * SMOOTH_SPEED));

        if (!smooth.running) {
            smooth.running = true;
            smooth.last = performance.now();
            smooth.raf = requestAnimationFrame(smoothTick);
        }
    }, { passive: false });

    $('#prevProject, #nextProject').click(function() {
        switchProject($(this).data('project'));
    });

    // Mide la proporción (alto / ancho) de todos los logos y guarda la mayor en --navRatio,
    // para que las cajas de navegación tengan la altura del logo más alto
    (function measureNavRatio() {
        var srcs = $('.project-logo').map(function() { return $(this).attr('src'); }).get();
        if (!srcs.length) return;
        var maxRatio = 0, pending = srcs.length;
        var $tmp = $('<div>').css({ position: 'absolute', left: '-9999px', top: 0, visibility: 'hidden' }).appendTo('body');
        srcs.forEach(function(src) {
            var img = new Image();
            img.style.width = '100px';
            img.style.height = 'auto';
            img.onload = img.onerror = function() {
                var h = img.getBoundingClientRect().height;
                if (h > 0) maxRatio = Math.max(maxRatio, h / 100);
                if (--pending === 0) {
                    if (maxRatio > 0) document.documentElement.style.setProperty('--navRatio', maxRatio);
                    $tmp.remove();
                }
            };
            $tmp.append(img);
            img.src = src;
        });
    })();


    // HOME: hover sobre las cajas (solo escritorio)
    // Al entrar en una caja desaparecen todos los logos y los contornos de las demás cajas,
    // y se ven la portada, el logo en color en el centro y los textos de ese proyecto
    function clearHomeHover() {
        $('.bt').show();
        $('#gallery').removeClass('hovering');
        $('.project').removeClass('active');
        $('#hoverLogo').removeClass('visible');
        $('#cursor').removeClass('show-text');
    }

    if ($(window).width() > 768) {
        $('.project').on('mouseenter', function() {
            if ($('body').hasClass('in-project')) return;   // con la tarjeta abierta no hay hover en la home
            $('.bt').hide();
            $('#gallery').addClass('hovering');
            $(this).addClass('active');
            $('#hoverLogo').attr('src', $(this).find('.project-logo').attr('src')).addClass('visible');
            $('#cursor').addClass('show-text');
        });

        $('.project').on('mouseleave', function() {
            clearHomeHover();
        });
    }

    // ---------- CURSOR PROPIO (todas las páginas que tengan #cursor) ----------
    // Sustituye al del sistema. Solo en escritorio y con ratón (no en móvil ni pantallas táctiles).
    var cursor = document.getElementById('cursor');
    var hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var lastX = -1, lastY = -1;

    // Sobre la tarjeta de proyecto (fondo oscuro) la caja pasa a clara; fuera de ella, oscura
    function setCursorTone(target) {
        if (!cursor || !target) return;
        cursor.classList.toggle('on-dark', !!target.closest('#projectCard, #goBack'));
    }
    // Recalcula el tono sin mover el ratón (p. ej. cuando la tarjeta sube por debajo del cursor)
    function refreshCursorTone() {
        if (lastX < 0) return;
        setCursorTone(document.elementFromPoint(lastX, lastY));
    }

    if (cursor && hasMouse && $(window).width() > 768) {
        $('body').addClass('custom-cursor');

        $(document).on('mousemove', function(e) {
            lastX = e.clientX; lastY = e.clientY;
            cursor.style.transform = 'translate(' + e.clientX + 'px, ' + e.clientY + 'px)';
            cursor.classList.add('active');
            setCursorTone(e.target);
        });

        // Sobre lo que se puede clicar, la caja se rellena.
        // Para que otro elemento lo active, añádelo a esta lista (o ponle la clase .clickable)
        var CLICKABLE = 'a, .bt, #prevProject, #nextProject, #goBack, .carousel-arrow, .clickable';
        // Sobre las cajas de navegación (rellenas de claro) el cursor pasa a oscuro
        var LIGHT = '#prevProject, #nextProject';
        $(document).on('mouseover', function(e) {
            cursor.classList.toggle('on-clickable', !!e.target.closest(CLICKABLE));
            cursor.classList.toggle('on-light', !!e.target.closest(LIGHT));
        });

        // Al hacer clic en cualquier sitio, la caja se rellena del color que tenga en ese momento.
        // Aunque el clic sea rápido, el relleno se completa (0.3s, como la transición) antes de vaciarse
        var FILL_MS = 200, pressStart = 0, pressTimer = null;
        $(document).on('mousedown', function() {
            clearTimeout(pressTimer);
            pressStart = Date.now();
            cursor.classList.add('pressed');
        });
        $(document).on('mouseup', function() {
            var wait = Math.max(0, FILL_MS - (Date.now() - pressStart));
            pressTimer = setTimeout(function() {
                cursor.classList.remove('pressed');
            }, wait);
        });

        // Al salir de la ventana se desvanece, y vuelve al entrar
        $(document).on('mouseleave', function() {
            cursor.classList.remove('active');
        });

        // STUFF: sobre una foto, la caja se encoge y aparece el texto ("click"), igual que el "see more" de la home
        $('.stuff .full-img').on('mouseenter', function() {
            cursor.classList.add('show-text');
        }).on('mouseleave', function() {
            cursor.classList.remove('show-text');
        });
    }
    
    // ---------- MÓVIL: respuesta al toque ----------
    // Las cajas de la home y las fotos de stuff crecen un poco mientras el dedo está encima
    // (también mientras se arrastra para hacer scroll) y vuelven a su tamaño al soltar.
    // El tamaño y la velocidad están en styles.css (.touch-pressed)
    var PRESSABLE = '.project, .stuff img';
    document.addEventListener('touchstart', function(e) {
        if (e.touches.length !== 1 || !e.target.closest) return;
        var el = e.target.closest(PRESSABLE);
        if (el) el.classList.add('touch-pressed');
    }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function(type) {
        document.addEventListener(type, function(e) {
            if (e.touches.length) return;
            $('.touch-pressed').removeClass('touch-pressed');
        }, { passive: true });
    });

    // ---------- STUFF EN MÓVIL: carrusel de fotos ----------
    // Título arriba en el centro; la foto actual en grande y, a los lados, asomando más pequeñas
    // y oscurecidas, la anterior y la siguiente. Se pasa de una a otra arrastrando hacia los lados
    // y se cierra arrastrando hacia abajo (como las tarjetas de los proyectos) o tocando fuera de la foto
    // Con opts.single (fotos de los proyectos) muestra una sola foto a pantalla completa, sin título ni vecinas
    function openMobileViewer(list, opts) {
        opts = opts || {};
        var items = list.map(function(s) { return s.trim(); }).filter(Boolean);
        if (!items.length) return;
        var SIDE_SCALE = 0.86;   // tamaño de la anterior y la siguiente (1 = igual que la actual)
        var SIDE_DARK = 0.45;    // brillo de la anterior y la siguiente (1 = sin oscurecer)
        var CHANGE = 0.2;        // recorrido lateral para pasar de foto (proporción del ancho de la foto)
        var FLICK = 0.4;         // velocidad de un golpe rápido que pasa de foto o cierra (px/ms)
        var LOCK = 10;           // píxeles antes de decidir si el gesto es lateral o hacia abajo
        var CLOSE_DOWN = 120;    // recorrido hacia abajo para cerrar al soltar (px)
        var OUT_MS = 350;        // lo que tarda en salir de la pantalla al cerrar

        var $v = $('<div id="mViewer"><div class="mv-title"></div><div class="mv-stage"></div></div>').appendTo('body');
        if (opts.single) $v.addClass('mv-single');
        var v = $v[0], stage = $v.find('.mv-stage')[0], title = $v.find('.mv-title')[0];
        $('body').addClass('viewer-open');

        var slides = items.map(function() {
            var el = document.createElement('div');
            el.className = 'mv-slide';
            stage.appendChild(el);
            return el;
        });
        // Cada foto o vídeo se carga cuando está cerca de la actual
        function load(i) {
            if (i < 0 || i >= items.length || slides[i].firstChild) return;
            var m;
            if (/\.mp4$/i.test(items[i])) {
                m = document.createElement('video');
                m.muted = true; m.loop = true; m.playsInline = true;
                m.setAttribute('playsinline', '');
                m.preload = 'auto';
            } else {
                m = document.createElement('img');
                m.alt = '';
            }
            m.src = items[i];
            slides[i].appendChild(m);
        }
        function keyword(src) { return src.split('/')[2] || ''; }   // el nombre de la carpeta, como en escritorio
        function slotW() { return slides[0].offsetWidth; }          // ancho de la foto actual (--mvW en styles.css)

        // Empieza siempre por el primero de data-related (en macMini, el vídeo), no por la foto tocada
        var index = 0;
        var pos = index;   // posición del carrusel; con decimales mientras se arrastra
        function render() {
            var W = slotW();
            slides.forEach(function(el, i) {
                var d = i - pos, a = Math.min(1, Math.abs(d));
                if (Math.abs(d) > 2.5) { el.style.visibility = 'hidden'; return; }
                el.style.visibility = '';
                el.style.transform = 'translate(-50%, -50%) translateX(' + (d * W) + 'px) scale(' + (1 - (1 - SIDE_SCALE) * a) + ')';
                el.style.filter = 'brightness(' + (1 - (1 - SIDE_DARK) * a) + ')';
            });
        }
        function setIndex(i) {
            index = i;
            title.textContent = keyword(items[i]);
            [i, i - 1, i + 1, i - 2, i + 2].forEach(load);
            slides.forEach(function(el, k) {     // solo se reproduce el vídeo que está en el centro
                var m = el.firstChild;
                if (!m || m.tagName !== 'VIDEO') return;
                if (k === i) { var p = m.play(); if (p && p.catch) p.catch(function() {}); }
                else m.pause();
            });
        }
        var anim = 0;
        function animateTo(target) {
            cancelAnimationFrame(anim);
            var from = pos, t0 = performance.now(), dur = 300;
            (function step(now) {
                var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
                pos = from + (target - from) * e;
                render();
                if (k < 1) anim = requestAnimationFrame(step);
            })(t0);
        }

        var closing = false;
        function close() {
            if (closing) return;
            closing = true;
            cancelAnimationFrame(anim);
            v.style.transition = 'transform ' + OUT_MS + 'ms cubic-bezier(0.25, 0.8, 0.4, 1)';
            v.style.transform = 'translateY(100%)';
            setTimeout(function() {
                $v.remove();
                $('body').removeClass('viewer-open');
                $(window).off('resize.mviewer');
            }, OUT_MS);
        }

        // Gestos
        var tracking = false, mode = null, sx, sy, dx, dy, basePos, samples;
        function velocity() {
            var last = samples[samples.length - 1], first = samples[0];
            for (var i = samples.length - 1; i >= 0; i--) {
                if (last.t - samples[i].t > 100) break;
                first = samples[i];
            }
            var dt = Math.max(1, last.t - first.t);
            return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
        }
        v.addEventListener('touchstart', function(e) {
            tracking = false;
            if (closing || e.touches.length !== 1) return;
            var t = e.touches[0];
            tracking = true; mode = null; dx = dy = 0;
            sx = t.clientX; sy = t.clientY;
            samples = [{ x: sx, y: sy, t: Date.now() }];
            cancelAnimationFrame(anim);
            basePos = pos;
        }, { passive: true });

        v.addEventListener('touchmove', function(e) {
            if (e.cancelable) e.preventDefault();     // dentro del carrusel la página nunca se desplaza
            if (!tracking) return;
            if (e.touches.length !== 1) { tracking = false; return; }
            var t = e.touches[0];
            dx = t.clientX - sx; dy = t.clientY - sy;
            samples.push({ x: t.clientX, y: t.clientY, t: Date.now() });
            if (samples.length > 20) samples.shift();
            if (!mode) {
                var ax = Math.abs(dx), ay = Math.abs(dy);
                if (ax < LOCK && ay < LOCK) return;
                if (ax >= ay) mode = 'side';
                else if (dy > 0) { mode = 'down'; v.style.transition = 'none'; }
                else { tracking = false; return; }
            }
            if (mode === 'side') {
                var p = basePos - dx / slotW(), last = items.length - 1;
                if (p < 0) p *= 0.3;                               // en la primera y la última foto, se resiste
                else if (p > last) p = last + (p - last) * 0.3;
                pos = p;
                render();
            } else {
                v.style.transform = 'translateY(' + Math.max(0, dy) + 'px)';
            }
        }, { passive: false });

        v.addEventListener('touchend', function(e) {
            if (!tracking) return;
            tracking = false;
            if (!mode) {
                // Toque sin arrastrar: fuera de la foto, cierra
                if (!e.target.closest('.mv-slide img, .mv-slide video')) { e.preventDefault(); close(); }
                return;
            }
            var vel = velocity();
            if (mode === 'side') {
                var target = index;
                if (dx < -slotW() * CHANGE || (vel.x < -FLICK && dx < -20)) target = index + 1;
                else if (dx > slotW() * CHANGE || (vel.x > FLICK && dx > 20)) target = index - 1;
                target = Math.max(0, Math.min(items.length - 1, target));
                if (target !== index) setIndex(target);
                animateTo(target);
            } else if (dy > CLOSE_DOWN || (vel.y > FLICK && dy > 40)) {
                close();
            } else {
                v.style.transition = 'transform 0.3s ease';
                v.style.transform = '';
            }
        });
        v.addEventListener('touchcancel', function() {
            if (!tracking) return;
            tracking = false;
            if (mode === 'side') animateTo(index);
            else if (mode === 'down') { v.style.transition = 'transform 0.3s ease'; v.style.transform = ''; }
        });

        $(window).on('resize.mviewer', render);
        setIndex(index);
        render();
    }

    // PROYECTOS EN MÓVIL: tocar una foto la abre sola a pantalla completa (no el proyecto entero).
    // Se cierra igual que las de stuff: arrastrando hacia abajo o tocando fuera de la foto.
    // El logo del principio y los vídeos no se abren
    $('.showProject').on('click', '.slide:not(.icon) > img', function() {
        if (!isMobile()) return;
        openMobileViewer([this.currentSrc || this.src], { single: true });
    });

    $(".full-img").click(function () {
        var imagenSrc = $(this).attr("src");
        var relatedMedia = $(this).data("related").split(',');

        // En móvil, el carrusel de arriba; en escritorio, el visor de siempre
        if (isMobile()) { openMobileViewer(relatedMedia); return; }
    
        var carouselIndex = 0;
    
        function getMediaHtml(src) {
            var isVideo = src.endsWith('.mp4');
            if (isVideo) {
                return `<video class='carousel-media' controls autoplay>
                            <source src='${src}' type='video/mp4'>
                            Tu navegador no soporta videos.
                        </video>`;
            } else {
                return `<img class='carousel-media' src='${src}' />`;
            }
        }
    
        function getKeyword(src) {
            return src.split('/')[2]; // Extraer palabra clave del src
        }    
        var carouselHtml = `
            <div id='carousel'>
                ${getMediaHtml(imagenSrc)}
                <div class='carousel-arrow carousel-arrow-left'>(←)</div>
                <div class='carousel-arrow carousel-arrow-right'>(→)</div>
                <div class='carousel-title'>${getKeyword(imagenSrc)}</div>
            </div>
        `;
    
        // Visor abierto: fondo oscuro, así que la caja del cursor pasa a clara
        $('body').addClass('viewer-open');
        $('#cursor').removeClass('show-text');

        $("body").append(`
            <div id='imagenGrandeDiv' style='position:fixed;top:0;left:0;height:100%;width:100%;background:rgba(25,25,30,0.99);display:flex;justify-content:center;align-items:center;cursor:pointer;z-index:10'>
                ${carouselHtml}
            </div>
        `);
    
        $('.carousel-arrow-right, .carousel-arrow-left').click(function (event) {
            event.stopPropagation();
            carouselIndex = (event.target.classList.contains('carousel-arrow-right') ?
                (carouselIndex + 1) : (carouselIndex + relatedMedia.length - 1)) % relatedMedia.length;
    
            var newSrc = relatedMedia[carouselIndex];
            $('.carousel-media').replaceWith(getMediaHtml(newSrc));
            $('.carousel-title').text(getKeyword(newSrc));
        });
    
        // Teclado del visor. Va con nombre propio (.visor) para poder quitarlo:
        // .off() elimina el de la imagen anterior, si quedara alguno, y .on() añade el nuevo.
        // Así nunca hay más de uno activo.
        $(document).off('keydown.visor').on('keydown.visor', function (event) {
            if ($('#imagenGrandeDiv').length) {
                switch (event.which) {
                    case 37: // Left Arrow Key
                        carouselIndex = (carouselIndex + relatedMedia.length - 1) % relatedMedia.length;
                        break;
                    case 39: // Right Arrow Key
                        carouselIndex = (carouselIndex + 1) % relatedMedia.length;
                        break;
                    default:
                        return; // Cualquier otra tecla no hace nada
                }
                var newSrc = relatedMedia[carouselIndex];
                $('.carousel-media').replaceWith(getMediaHtml(newSrc));
                $('.carousel-title').text(getKeyword(newSrc));
            }
        });

        $("#imagenGrandeDiv").click(function (event) {
            if (!$(event.target).closest("video").length) {
                $('#imagenGrandeDiv').remove();
                $(document).off('keydown.visor'); // Al cerrar el visor se quita el teclado
                $('body').removeClass('viewer-open');
            }
        });
    
        $(".carousel-arrow").click(function (event) {
            event.stopPropagation();
        });
    });
    

    function checkIfStuffPage() {
        return window.location.href.indexOf('stuff.html') !== -1;
    }

    function toggleClassForStuffPage() {
        if ($(window).width() < 768) { 
            if (checkIfStuffPage()) {
                $('.bt').addClass('w');
            } else {
                $('.bt').removeClass('w');
            }
        }
    }

    toggleClassForStuffPage();

    $(window).on('popstate', function() {
        toggleClassForStuffPage();
    });

    $(window).resize(function() {
        toggleClassForStuffPage();
    });
});