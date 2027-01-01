"""Build the public, fictional game board. Python 3.13, Shapely 2.2.
No input files, network, survey coordinates or map services are used.
The shipped JSON is sufficient for a normal npm build.
"""
from collections import defaultdict
from math import atan2, cos, sin, pi, hypot, floor
from pathlib import Path
from random import Random
import json
from shapely import union_all, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "city" / "illustration.json"
rng = Random(51279)
bounds = [-3550, -2450, 3650, 2350]
world = box(*bounds)
roads, buildings, places = [], [], []
lots = defaultdict(list)
reservations, plazas, parks = [], [], []


def pair(x, z):
    return [round(x, 2), round(z, 2)]


def river(x):
    return -540 + 148 * sin(x / 865) - 54 * sin(x / 320)


def half(x):
    return 109 + 12 * cos(x / 415) + 6 * sin(x / 120)


# A sinuous ribbon with three pairs of bridge decks. All junctions below
# use shared coordinates so both vehicle classes can route between districts.
xs = list(range(bounds[0] - 50, bounds[2] + 51, 45))
xs.append(bounds[2] + 100)
shore = [pair(x, river(x) - half(x)) for x in xs]
shore += [pair(x, river(x) + half(x)) for x in reversed(xs)]
main_channel = orient(Polygon(shore))
# A tributary and a peninsula for the old stone bridge. The walking axis stays
# clear of the motor road. These are illustrative banks, not survey lines.
creek = LineString([(-3314,-256),(-3250,-265),(-3147,-265),(-3126,-274),
                    (-3108,-299),(-3106,-324),(-3115,-367),(-3112,-428)]).buffer(23.7)
water = orient(main_channel.union(creek))
columns = [-3010, -2650, -2320, -2060, -1810, -1480, -1230, -1030, -840,
           -660, -500, -355, -210, 0, 180, 410, 630, 870, 1140, 1410, 1690,
           1990, 2310, 2670, 3130]
vertical = ('新都大道 新业街 田园路 山前路 同弓路 金川路 古樟路 城西路 文峰路 '
            '北街 塔山路 星月巷 兰桂街 大桥路 公园路 春江路 溪东路 望江路 竹林街 '
            '芳村路 富足路 香樟街 东湖路 枫香路 东站路').split()
north = [-2000, -1700, -1430, -1190, -985, -810, -746]
south = [-334, -165, 0, 160, 350, 555, 780, 1030, 1340, 1660, 2020]
avenues = ('站前路 银桂路 龙川路 柚花路 外港大道 新城路 紫港路 '
           '滨江路 北门街 白马路 人民路 文峰东路 学府路 天马路 定阳南路 '
           '南湖路 青石街 城南大道').split()
decks = {0: '常山大桥', -1480: '金川大桥', 1690: '富足山大桥'}


def road(name, pts, w=4, kind='residential', bridge=False):
    s = 0 if kind in ('pedestrian', 'footway') else 3.9 if w >= 4.8 else 2.35
    roads.append(dict(n=name, k=kind, w=w, b=bridge, s=2.35 if bridge else s, p=pts))


def node(x, z):
    if z in (-334, -746):
        return pair(x, river(x) + (206 if z == -334 else -206))
    if z in (-810, -985):
        return pair(x, z + (river(x) + 540) * (1 if z == -810 else 0.78))
    # Different rhythms for the old blocks, the hills and the station forecourt.
    if z == -165 and x > 180:
        return pair(x, (river(x) + 206 + node(x, 0)[1]) / 2)
    if z == -2000 or (abs(x) <= 1030 and -165 <= z <= 555):
        return [x, z]
    if x in decks:
        return [x, z]
    u = sin(z / 394 + x / 733)
    v = sin(x / 462 - z / 641)
    return pair(x + 46 * u, z + 52 * v)


for rows in [north, south]:
    for z in rows:
        line = [node(x, z) for x in columns]
        name = avenues[(north + south).index(z)]
        main = z in (-334, 0, 350, 780, -2000, -985, -746, -1430, 1340)
        if z == -334:
            m = columns.index(-1030)
            road('南滨江路', line[:m+1], 5.3, 'secondary')
            line = line[m:]
        if z == 350:
            m = columns.index(-840)
            road('文峰西路', line[:m+1], 5.85, 'secondary')
            line = line[m:]
        if z == 0:
            m = columns.index(-210)
            cross = columns.index(-660)
            road('大街', line[:cross+1], 4.5, 'secondary')
            road('红旗街', line[cross:m+1], 4.5, 'secondary')
            line = line[m:]
        road(name, line, 5.85 if main else 3.8, 'secondary' if main else 'residential')
    for i, x in enumerate(columns):
        name = '大桥北路' if x == 0 and rows is north else vertical[i]
        if rows is north and x == 1410:
            name = '朝阳路'
        main = x in decks or i % 4 == 0
        road(name, [node(x, z) for z in rows], 5.8 if main else 3.65,
             'primary' if main else 'residential')

for x, name in decks.items():
    z = river(x)
    for sign in (1, -1):
        a, b = pair(x + sign * 6.5, z + 143), pair(x + sign * 6.5, z - 143)
        path = [node(x, -334), a, b, node(x, -746)]
        if sign < 0:
            path.reverse()
        for j in range(3):
            road(name, path[j:j+2], 5.55, 'primary', j == 1)
# The first two spans anchor the towers, not their approach lanes.
roads.sort(key=lambda r: not r['b'])


def split(point, street):
    for r in roads:
        if r['n'] != street:
            continue
        pts = r['p']
        for i in range(1, len(pts)):
            if LineString(pts[i-1:i+1]).distance(Point(point)) < .001:
                if point not in pts:
                    pts.insert(i, point)
                return
    raise ValueError(street)


# Fine grain pedestrian lanes. Their portals align with the centre of the gate.
for x, name in [(-760, '北门里巷'), (-585, '书坊巷'), (-438, '竹篱巷'), (-285, '花市巷')]:
    split([x, -165], '北门街')
    split([x, 0], '大街' if x < -660 else '红旗街')
    road(name, [[x, 0], [x, -98], [x, -165]], 2.55, 'pedestrian')
for x, name in [(-840, '文峰路'), (-660, '北街'), (-500, '塔山路'), (-355, '星月巷'), (-210, '兰桂街')]:
    split([x, -98], name)
road('小市弄', [[x, -98] for x in [-840, -760, -660, -585, -500, -438, -355, -285, -210]], 1.76, 'footway')

# Hillside boulevards, with fewer cross streets near the edges.
pts = [node(x, south[-1]) for x in columns[::4]]
outer = [pair(x, q + 149 + 48 * sin(x/396)) for x, q in pts]
road('南环路', outer, 6, 'primary')
for a, b in zip(pts, outer):
    road('南环支路', [a, b], 3.65)

road('溪畔路', [node(-3010,-165),[-3087,-178],[-3190,-187]], 4.05)
road('傥溪桥', [[-3190,-187],[-3190,-229],[-3190,-301],[-3190,-341]], 2.68,'footway')

lines = [(r, LineString(r['p'])) for r in roads]
# No implicit junctions or overlapping roads. Both graphs must agree on turns.
for i, (a, first) in enumerate(lines):
    for b, second in lines[:i]:
        hit = first.intersection(second)
        if hit.is_empty:
            continue
        for p in getattr(hit, 'geoms', [hit]):
            assert p.geom_type == 'Point' and [p.x,p.y] in a['p'] and [p.x,p.y] in b['p'], (a['n'],b['n'],p)
asphalt = union_all([l.buffer(r['w'], quad_segs=4) for r, l in lines if r['s']])
paving = union_all([l.buffer(r['w']+r['s'], quad_segs=4) for r, l in lines])


def reserve(x, z, w, d):
    return box(x-w/2, z-d/2, x+w/2, z+d/2)


def place(key, x, z, w, d, a=0):
    places.append([key, x, z, round(a, 6), w, d])
    rect = reserve(x, z, w+1, d+1)
    reservations.append(rect)
    plazas.append(rect)


place('bun', -71, -10.85, 7.55, 3.65)
place('pie', 83, -10.85, 7.7, 3.65)
place('park', -79, 28, 40, 32, pi)
place('beimen', -760, -45, 26, 25)
place('heritage', -679, -49, 22, 24, pi/2)
place('wenchang', 1000, -1285, 48, 48)
for plot in [reserve(-675,-49,35,26), reserve(1000,-1250,21,37)]:
    reservations.append(plot)
    plazas.append(plot)
parks.append(reserve(1000,-1285,107,83))
# Seven bespoke buildings. These are stage positions in the illustrated town.
# Footprints in this generator are axis-aligned envelopes after rotation.
place('pagoda', -576, 274, 32, 34)
places.append(['tangxi', -3190, -265, 0, 7.6, 57])
reservations.append(reserve(-3190,-265,137,140))
for side in [-1,1]:
    plazas.append(reserve(-3190,-265+side*33.3,13.8,12))
place('tashanGate', -576, 319, 18, 6)
place('huoran', -598, 272, 10, 9)
place('academy', -556, 260, 21, 16)
place('library', -724, 122, 54, 40)
place('citrus', -871, 319, 39, 39, pi/4)
place('dechuan', -245, 232, 36, 30, pi/2)
place('lize', -165, 202, 20, 36, pi)
forecourt = reserve(-165,179,29,25)
reservations.append(forecourt)
plazas.append(forecourt)
place('expo', 1310, -728, 148, 170, pi/2)
for area in [reserve(-724,145,62,20), reserve(-869,320,43,40), reserve(-222,232,17,36),
             reserve(1390,-728,28,179),reserve(1310,-637,158,11),reserve(-576,330,31,23)]:
    reservations.append(area)
    plazas.append(area)
reservations.extend([reserve(-724,123,62,43), reserve(1310,-728,163,184),reserve(-245,232,40,36)])
place('wenfeng', -722, 502, 54, 48)
plazas.append(reserve(-722,475,81,16))
# Fictional stage only. No survey coordinate is inferred for the postal clock.
place('post', -808, 324, 34, 18)
for area in [reserve(-808,335,45,12), reserve(-828,324,6,18)]:
    reservations.append(area)
    plazas.append(area)
# The temple forecourt links to the southern street. The memorial arch
# is a compressed outlying stop in the north, not a surveyed position.
places.extend([['huayan',-1374,982,0,64,76],['cheng',-786,-131,0,19,38],['wugu',-1331,-1472,0,14,7]])
reservations.extend([reserve(-1374,982,72,84),reserve(-786,-131,23,52),reserve(-1331,-1472,32,38)])
for court in [reserve(-1374,1028,12,35), reserve(-786,-104,12,14), reserve(-1331,-1464,10,42)]:
    reservations.append(court)
    plazas.append(court)
place('gym', -115, -1112, 54, 41)
place('mall', 726, -1242, 48, 31)
place('station', 2812, -2058, 96, 44)
for x in (-71, 83):
    reservations.append(reserve(x, -15.1, 9.8, 13))
for params in [(-760,-26,40,36), (-576,294,40,55), (-722,513,81,67),
               (-115,-1085,79,65), (726,-1225,69,46), (2812,-2033,154,52)]:
    area = reserve(*params)
    reservations.append(area)
    plazas.append(area)
reservations.extend([reserve(2812,-2094,430,98),reserve(-576,276,104,108)])
parks.extend([reserve(-576,276,104,108), reserve(-79,42,70,63)])
for x, name in [(-298,'pavilion'),(-1125,'museum')]:
    l = next(l for r,l in lines if r['n']==('滨江路' if x==-298 else '南滨江路'))
    p = l.interpolate(l.project(Point(x,river(x)+206)))
    z = round(p.y + (-41 if name=='pavilion' else 48),2)
    place(name,x,z,11 if name=='pavilion' else 53,12 if name=='pavilion' else 38,
          0 if name=='pavilion' else pi)
    area = reserve(x,(z+p.y)/2,15 if name=='pavilion' else 62,abs(z-p.y)+4)
    reservations.append(area)
    plazas.append(area)
for x,z,rx,rz in [(-1730,1020,134,144),(1910,855,161,188),(1050,-1420,127,134),
                   (-2350,-1450,152,82),(195,1725,146,109),(2490,110,125,93)]:
    parks.append(reserve(x,z,rx,rz).buffer(16))
green = union_all(parks).difference(paving)
walk = union_all([paving,*plazas]).difference(asphalt)
avoid = union_all([paving.buffer(.45), water.buffer(19), green, *reservations])
prepare(avoid)


def cells(house):
    x,z,X,Z = house.bounds
    for i in range(floor(x/52),floor(X/52)+1):
        for j in range(floor(z/52),floor(Z/52)+1):
            yield i,j


def add_lot(x,z,a,w,d,h,style,name,front=0):
    c,s = cos(a),sin(a)
    house = Polygon([(x+u*w*c/2+v*d*s/2,z-u*w*s/2+v*d*c/2)
                     for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]])
    if avoid.intersects(house):
        return
    keys = list(cells(house))
    if any(item.intersects(house) for k in keys for item in lots[k]):
        return
    for k in keys:
        lots[k].append(house)
    buildings.append([*pair(x,z),round(a,5),round(w,2),round(d,2),round(h,2),style,name,front])


# A short hand-plotted shopping street. Keep narrow gaps for side lanes.
# Front numbers 10..18 select individual models (0 and 1 are standard lots).
def shop(x, side, width, depth, h, model, inset=0):
    street = '红旗街' if x > -660 else '大街'
    before = len(buildings)
    add_lot(x, side*(7.65+depth/2+inset), 0 if side<0 else pi,
            width,depth,h,'shop' if h>10 else 'old',street,10+model)
    assert len(buildings) == before+1, (x,side,model)

for x,w,d,h,model,offset in [
        (-710,10,9,7.2,7,.2),(-699.65,10,10,9.1,2,0),(-689,10.5,11,10.1,6,.1),
        (-675.1,15.4,12,15,8,0),(-648.3,9.3,10,10.8,3,.2),(-637.8,11,10,8.4,0,0),
        (-627.6,8.7,9,6.6,1,.15),(-617.5,10.7,11,9.4,5,.06),(-605.4,12.6,10,11.7,4,.29),
        (-593.85,9.7,9,7.4,7,.08)]:
    shop(x,-1,w,d,h,model,offset)
for x,w,d,h,model,offset in [
        (-695,9.3,9,7,1,.4),(-684.2,11.1,10,9,5,.14),(-672.6,10.6,11,12,4,0),
        (-647.9,10.2,11,9.8,6,0),(-636.3,11.9,10,8.6,2,.11),(-623.6,12.4,11,11.6,3,.26),
        (-612.4,8.8,9,7.8,7,.16),(-601.3,12.5,11,10.3,6,0)]:
    shop(x,1,w,d,h,model,offset)

# Two bespoke elevations face the fountain, with a view through the centre.
for x,w,h,front in [(-745,34,21,19), (-700,31,18,20)]:
    add_lot(x,463,0,w,11.5,h,'shop','文峰广场',front)
    assert buildings[-1][-1] == front
for layer in (0,1):
    for r, line in sorted(lines,key=lambda v:v[0]['w']):
        if r['b'] or r['n'] in decks.values() or r['n'] in ('傥溪桥','溪畔路'):
            continue
        for side in (-1,1):
            u = 5 + rng.random()*9
            while u < line.length-5:
                p = line.interpolate(u)
                q = line.interpolate(u+2)
                a = -atan2(q.y-p.y, q.x-p.x)
                x,z = p.x,p.y
                core = abs(x)<1100 and -410<z<860
                if -945 < x < -260 and -192<z<130:
                    style='old'
                elif (x<-1810 and z>1060) or (x>2180 and z>660):
                    style='factory'
                elif z<-700 or (abs(x)>1310 and z<530):
                    style = 'modern' if rng.random()<.56 else 'house'
                elif core and not layer and (r['w']>=4.5 or rng.random()<.39):
                    style='shop'
                else:
                    style='house'
                w,d,h = {'modern':(23,17,57),'shop':(13,13,14),'old':(9,9,7.5),
                         'factory':(32,22,10),'house':(16,12,14)}[style]
                w *= rng.uniform(.79,1.29)
                d *= rng.uniform(.85,1.14)
                h *= rng.uniform(.72,1.4)
                u += w + (rng.uniform(.4,2.0) if style in ('old','shop') else rng.uniform(3,12))
                if layer and ((not core and rng.random()<.55) or style=='old'):
                    continue
                if not core and (z>1450 or abs(x)>2710) and rng.random()<.36:
                    continue
                if not layer and r['n'] in ('滨江路','南滨江路','紫港路') and ((z<-550)==(side>0)):
                    continue
                setback = r['s'] + r['w'] + d*.5 + (32 if layer else .8)
                x += side * sin(a) * setback
                z += side * cos(a) * setback
                add_lot(x,z,a+(pi if side>0 else 0),w,d,h,style,r['n'])


def parts(geom):
    if geom.geom_type=='Polygon':
        if geom.area>.12:
            yield geom
    elif hasattr(geom,'geoms'):
        for obj in geom.geoms:
            yield from parts(obj)


def ring(r):
    return [pair(x,z) for x,z in list(r.coords)[:-1]]


def tile(geom):
    chunks = defaultdict(list)
    for p in parts(geom.simplify(.075)):
        x,z,X,Z=p.bounds
        for i in range(floor(x/360),floor(X/360)+1):
            for j in range(floor(z/360),floor(Z/360)+1):
                g = p.intersection(box(i*360,j*360,i*360+360,j*360+360))
                for piece in parts(g):
                    chunks[i,j].append([ring(piece.exterior),*[ring(k) for k in piece.interiors]])
    return list(chunks.values())


heights, classes = [], []
for z in range(-3800,3801,50):
    for x in range(-4800,4801,50):
        margin = max(abs(x)-3260, abs(z)-2330, 0)
        ridge = 175+73*cos(z/193+x/290)+54*sin(x/94)*cos(z/102)+28*sin((x-z)/52)
        h = min(1,margin/480)*ridge
        heights.append(round(h,1))
        shade = sin(x/117)*cos(z/265)+sin(x/194-z/163)
        classes.append(3 if h or shade>.86 or green.contains(Point(x,z)) else 2 if shade>0 else 1)
frame = dict(x=-4800,z=-3800,step=50,nx=193,nz=153)
anchors = dict(bridge=[6.5,-406,0],gold=[-1486.5,round(river(-1480)-116,2),pi],
               west=[*node(-2320,780),-pi/2],south=[*node(410,1340),0],
               east=[1696.5,round(river(1690)+119,2),0],factory=[*node(-2650,1660),-pi/2])
views = [[[-104,38,-453],[11,12,-542],55,'常山大桥'],
         [[-746,5.1,-11],[-762,6,-55],55,'北门老街'],
         [[-728,6.5,532],[-721,5.7,487],55,'文峰广场'],
         [[-93,2.75,3],[-59,4.35,-5],61,'白马路'],
         [[2817,3.25,-2016],[2811,7.45,-2050],61,'常山站']]
payload = dict(edition='illustration',bounds=bounds,roads=roads,places=places,
               anchors=anchors,views=views,buildings=buildings,banks=[ring(water.exterior)],
               curbs=[ring(p.exterior) for p in parts(asphalt)],
               areas=dict(grass=tile(world.difference(water)),walk=tile(walk),road=tile(asphalt),
                          green=tile(green),water=tile(main_channel),inlet=tile(creek.difference(main_channel))),
               cover=dict(**frame,classes=classes), hills=dict(**frame,heights=heights))
OUT.write_bytes(json.dumps(payload,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()+b'\n')
print(OUT.name,OUT.stat().st_size,'bytes',len(roads),'paths',len(buildings),'buildings')
