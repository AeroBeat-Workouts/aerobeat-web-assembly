"""Emit synthetic speech prompts as JSON lines. Never derive prompts from mic data."""
import json

# Command examples test speech recognition; this is not a list of permitted actions.
COMMANDS = ('Back', 'Scroll up', 'Scroll down', 'Next', 'Previous', 'Home',
            'Settings', 'Play', 'More', 'Retry', 'Continue', 'Experiments',
            'Boxing', 'Flow', 'Mixed', 'Left', 'Right', 'Cancel')
NEAR = ('Hey', 'Aero', 'Arrow', 'Hey Aaron', 'Hey Eric', 'Hey Arlo', 'Hey Earl',
        'Hey Alice', 'Hey Hero', 'Hey there', 'Hey everyone', 'Hey radio',
        'Hey zero', 'Hey Carol', 'Say Aero', 'Play Aero', 'An arrow', 'A narrow road',
        'They care about it', 'The air is cold', 'Stay here', 'Take care of it',
        'Where is the arrow?', 'Turn the air off', 'AeroBeat', 'Hey, are you ready?')
TALK = (
    'I think we have time for one more round.', 'Do you want to go back to the start?',
    'My headset is on the table next to the window.', 'I can see the settings now.',
    'Please play the next one.', 'No, the other left.', 'Three, two, one, go!',
    'Can you hear me over there?', 'The previous track was a bit too fast.',
    'Should I scroll down or just wait?', 'We should leave in about an hour.',
    'That was close. I almost missed it.', 'I am going home after lunch.',
    'Keep your hands up and move to the right.', 'Could you close the door?',
    'The weather is clearing up. Shall we go outside?', 'What would you like for dinner?',
    'I forgot where I put my keys.', 'Delete', 'Buy now', 'Sign out', 'Allow microphone')


def prompts():
    for label, texts in (
        ('wake', ('Hey Aero.', 'Hey, Aero!', 'Hey Aero?', 'Hey Aero!')),
        ('negative', NEAR + TALK), ('command', COMMANDS),
        ('combined', [f'Hey Aero{pause} {command}.' for pause in ('', ',')
                      for command in COMMANDS]),
    ):
        for i, text in enumerate(texts):
            yield {'id': f'{label}-{i:03}', 'label': label, 'text': text}


if __name__ == '__main__':
    for prompt in prompts():
        print(json.dumps(prompt))
