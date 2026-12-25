"""Encode playthrough frames in a disposable Blender session."""
import bpy
import sys
extra='--outings' in sys.argv
journey='--journey' in sys.argv
repairs='--clock' in sys.argv
storm='--storm' in sys.argv
snow='--snow' in sys.argv
rain='--rain' in sys.argv
from pathlib import Path
game=Path(__file__).resolve().parents[1]
frames=sorted((game/'checks'/('clock' if repairs else 'storm' if storm else 'snow' if snow else 'rain' if rain else 'journey' if journey else 'outings' if extra else 'frames')).glob('*.jpg'))
scene=bpy.context.scene
scene.render.resolution_x=1280
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.fps=24
scene.view_settings.view_transform='Standard'
scene.frame_start=1
scene.frame_end=len(frames)
editor=scene.sequence_editor_create()
strip=editor.strips.new_image('In-game preview',str(frames[0]),1,1)
for frame in frames[1:]:
    strip.elements.append(frame.name)
strip.frame_final_duration=len(frames)
scene.render.use_sequencer=True
scene.render.image_settings.media_type='VIDEO'
scene.render.ffmpeg.format='MPEG4'
scene.render.ffmpeg.codec='H264'
scene.render.ffmpeg.constant_rate_factor='HIGH'
scene.render.ffmpeg.audio_codec='NONE'
scene.render.filepath=str(game/('Inside the Clock.mp4' if repairs else 'The Storm at Larch.mp4' if storm else 'First Snow at Larch.mp4' if snow else 'Two Taps in the Rain.mp4' if rain else 'A Day at Larch.mp4' if journey else 'Two More Adventures.mp4' if extra else 'Larch - Gameplay.mp4'))
scene.render.use_file_extension=False
bpy.ops.render.render(animation=True)
