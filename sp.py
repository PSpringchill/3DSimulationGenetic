import json, struct
from pathlib import Path
p = Path('/Users/springchill/Documents/world/models/spring.glb')
with p.open('rb') as f:
    data = f.read()
magic, version, length = struct.unpack_from('<4sII', data, 0)
assert magic == b'glTF'
offset = 12
json_chunk = None
while offset < length:
    chunk_len, chunk_type = struct.unpack_from('<I4s', data, offset)
    offset += 8
    chunk = data[offset:offset+chunk_len]
    offset += chunk_len
    if chunk_type == b'JSON':
        json_chunk = chunk
        break
if json_chunk is None:
    raise SystemExit('No JSON chunk found')
obj = json.loads(json_chunk.decode('utf-8'))
node_names = [n.get('name','') for n in obj.get('nodes', []) if n.get('name')]
mesh_names = [m.get('name','') for m in obj.get('meshes', []) if m.get('name')]
print('node_count', len(obj.get('nodes', [])))
print('mesh_count', len(obj.get('meshes', [])))
print('first_120_node_names:')
for name in node_names[:120]:
    print(name)
print('first_120_mesh_names:')
for name in mesh_names[:120]:
    print(name)
print('has Object_49 node?', 'Object_49' in node_names)
print('has Object_49 mesh?', 'Object_49' in mesh_names)
print('has Object_53 node?', 'Object_53' in node_names)
print('has Object_53 mesh?', 'Object_53' in mesh_names)
