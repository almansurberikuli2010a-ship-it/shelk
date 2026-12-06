"""Checks for the audio tools: python -m unittest discover tools/audio"""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from dsp import reseed  # noqa: E402
from gen_audio import to_float  # noqa: E402
from sfx import SFX  # noqa: E402
from music import MUSIC  # noqa: E402


class WavImport(unittest.TestCase):
    def test_int16(self):
        np.testing.assert_allclose(to_float(np.array([-32768, 0, 16384], np.int16)), [-1, 0, 0.5])

    def test_int32(self):
        np.testing.assert_allclose(to_float(np.array([-2 ** 31, 2 ** 30], np.int32)), [-1, 0.5])

    def test_uint8(self):
        np.testing.assert_allclose(to_float(np.array([0, 128, 192], np.uint8)), [-1, 0, 0.5])

    def test_float_kept(self):
        np.testing.assert_allclose(to_float(np.array([-0.25, 0.75], np.float32)), [-0.25, 0.75])

    def test_unsupported(self):
        with self.assertRaises(ValueError):
            to_float(np.array([1], np.uint16))


class OrderIndependent(unittest.TestCase):
    def build(self, name):
        fn = {**SFX, **MUSIC}[name][0]
        reseed(name)
        return np.asarray(fn(), float)

    def test_same_after_other_assets(self):
        alone = self.build("mouse_die")
        self.build("fire_crackle")  # consumes a lot of random numbers
        self.build("crown_drop")
        np.testing.assert_array_equal(alone, self.build("mouse_die"))

    def test_music_too(self):
        a = self.build("music_night")
        self.build("snow_roll")
        np.testing.assert_array_equal(a, self.build("music_night"))


if __name__ == "__main__":
    unittest.main()
