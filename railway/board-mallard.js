// Click the platform sign to ride the locomotive. X returns to the platform.
(function () {
    var id, config;
    function readConfig() {
        try { return JSON.parse(Entities.getEntityProperties(id, ['userData']).userData).ncmBoarding; } catch (e) { return null; }
    }
    function leave(event) {
        if (!config || String(event.text || '').toLowerCase() !== 'x' || String(MyAvatar.parentID) !== config.driverID) return;
        var sign = Entities.getEntityProperties(id, ['position']);
        MyAvatar.parentID = Uuid.NULL;
        MyAvatar.position = Vec3.sum(sign.position, {x:0,y:1,z:2});
    }
    this.preload = function (entityID) {
        id = entityID;
        config = readConfig();
        Controller.keyPressEvent.connect(leave);
        print('NCM_BOARDING_READY '+id+' configured='+Boolean(config));
    };
    this.clickDownOnEntity = function (entityID, event) {
        config = readConfig();
        print('NCM_BOARDING_CLICK '+id+' configured='+Boolean(config));
        if (!config) return;
        var train = Entities.getEntityProperties(config.driverID, ['type','position']);
        print('NCM_BOARDING_TRAIN '+String(train.type));
        if (train.type !== 'Box') return;
        MyAvatar.parentID = config.driverID;
        MyAvatar.localPosition = {x:0,y:3.5,z:3};
        MyAvatar.localOrientation = Quat.IDENTITY;
        Camera.mode = 'third person';
    };
    this.unload = function () { Controller.keyPressEvent.disconnect(leave); };
});
