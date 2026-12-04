// BTTF private visitor ride entity. Only this script is uploaded to ATP.
(function () {
    this.preload = function (rideEntityID) {
        'use strict';
        var ROOT = '{f1b0bb56-fc6f-4d07-bf0f-9f98a5531472}';
        var seat = { x: -0.62, y: 1.05, z: -3.0 };
        var active = true, seated = false, moved = false, pending = null, ticks = 0, timer;
        var sign = '{582f120f-4242-4ec8-a8c1-bc0cf12893d9}', channel = 'NCM-BTTF-SEATS-20261204', request = String(Uuid.generate());
        var orbit = true, drag = null, yaw = 35, pitch = 18, distance = 14;
        var old = { parent: MyAvatar.parentID, position: MyAvatar.position, rotation: MyAvatar.orientation, camera: Camera.mode, cameraParent: Camera.parentID, cameraEntity: Camera.cameraEntity, cameraPosition: Camera.localPosition, cameraRotation: Camera.localRotation, collisions: MyAvatar.collisionsEnabled };
        function placeCamera() { var y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; var pos = {x: distance * Math.sin(y) * Math.cos(p), y: 1 + distance * Math.sin(p), z: distance * Math.cos(y) * Math.cos(p)}; Camera.parentID = ROOT; Camera.parentJointIndex = -1; Camera.localPosition = pos; Camera.localRotation = Quat.lookAtSimple(pos, {x: 0, y: 1, z: 0}); Camera.mode = 'entity'; }
        function cleanup() { if (timer) Script.clearInterval(timer); Messages.messageReceived.disconnect(receive); Messages.unsubscribe(channel); Controller.keyPressEvent.disconnect(key); Controller.mousePressEvent.disconnect(mousePress); Controller.mouseMoveEvent.disconnect(mouseMove); Controller.mouseReleaseEvent.disconnect(mouseRelease); Controller.wheelEvent.disconnect(wheel); }
        function leave() { if (!active) return; active = false; Entities.callEntityServerMethod(sign,'releaseSeat',[]); cleanup(); if (String(MyAvatar.parentID).toLowerCase() === ROOT) MyAvatar.parentID = old.parent || null; if (seated || moved) { MyAvatar.position = old.position; MyAvatar.orientation = old.rotation; } MyAvatar.collisionsEnabled = old.collisions; Camera.parentID = old.cameraParent || null; Camera.cameraEntity = old.cameraEntity; Camera.localPosition = old.cameraPosition; Camera.localRotation = old.cameraRotation; Camera.mode = old.camera; Entities.deleteEntity(rideEntityID); }
        function key(event) { var k = String(event.text || '').toLowerCase(); if (k === 'x') leave(); else if (k === 'v' && active) { orbit = !orbit; if (orbit) placeCamera(); else { Camera.parentID = null; Camera.cameraEntity = null; Camera.mode = 'first person'; } } }
        function mousePress(event) { if (orbit && event.isRightButton) drag = {x: event.x, y: event.y}; }
        function mouseMove(event) { if (!drag || !orbit) return; yaw -= (event.x - drag.x) * 0.35; pitch = Math.max(-10, Math.min(80, pitch + (event.y - drag.y) * 0.3)); drag = {x: event.x, y: event.y}; placeCamera(); }
        function mouseRelease(event) { if (event.isRightButton) drag = null; }
        function wheel(event) { if (!orbit) return; distance = Math.max(5, Math.min(30, distance * (event.delta > 0 ? 0.88 : 1.14))); placeCamera(); }
        function receive(c, text) { if (c !== channel || !active) return; var r; try { r = JSON.parse(text); } catch (e) { return; } if (String(r.recipient).toLowerCase() !== String(MyAvatar.sessionUUID).toLowerCase() || r.request !== request) return; if (r.error) { Window.alert(r.error); leave(); return; } if (r.seat) pending = r.seat; }
        function tick() { if (!active) return; if (seated) { Entities.callEntityServerMethod(sign,'heartbeat',[]); return; } if (++ticks > 12) { Window.alert('The BTTF train could not be loaded. Please try again.'); leave(); return; } if (!pending) { Entities.callEntityServerMethod(sign,'reserve',[request]); return; } var p = Entities.getEntityProperties(ROOT,['type']); if (!p.type) { var wp = pending.worldPosition; if (!moved && wp && isFinite(wp.x) && isFinite(wp.y) && isFinite(wp.z)) { moved = true; MyAvatar.position = {x:wp.x,y:wp.y+2,z:wp.z}; } return; } seated = true; MyAvatar.collisionsEnabled = false; MyAvatar.parentID = ROOT; MyAvatar.parentJointIndex = 65535; MyAvatar.localPosition = pending.position; placeCamera(); print('NCM_BTTF_RIDE_SEATED'); }
        Messages.subscribe(channel); Messages.messageReceived.connect(receive);
        Controller.keyPressEvent.connect(key); Controller.mousePressEvent.connect(mousePress); Controller.mouseMoveEvent.connect(mouseMove); Controller.mouseReleaseEvent.connect(mouseRelease); Controller.wheelEvent.connect(wheel);
        this.unload = function () { if (active) leave(); };
        timer = Script.setInterval(tick,2000); tick(); print('NCM_BTTF_RIDE_READY');
    };
});
