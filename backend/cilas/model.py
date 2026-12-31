"""LightGBM classifier with isotonic calibration on later, unseen months."""

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.isotonic import IsotonicRegression

from . import config
from .features import FEATURES


class RiskModel:
    def fit(self, train, calibration):
        self.gbm = lgb.LGBMClassifier(
            n_estimators=150, learning_rate=0.04, num_leaves=15, min_child_samples=100,
            random_state=config.SEED, deterministic=True, force_row_wise=True,
            n_jobs=4, verbose=-1,
        ).fit(train[FEATURES], train["bad"])
        self.iso = IsotonicRegression(y_min=0.01, y_max=0.99, out_of_bounds="clip")
        self.iso.fit(self._raw(calibration), calibration["bad"])
        return self

    def _raw(self, df):
        return self.gbm.predict_proba(df[FEATURES])[:, 1]

    def predict(self, df):
        return self.iso.predict(self._raw(df))


def split_and_fit(feats):
    """Train on early months, calibrate on the next, return (model, scored test rows)."""
    def months(which):
        return feats[feats["month"].isin(which)]

    model = RiskModel().fit(months(config.TRAIN_MONTHS), months(config.CALIBRATION_MONTHS))
    test = months(config.TEST_MONTHS).copy()
    test["risk"] = model.predict(test)
    return model, test


def brier(p, y):
    return float(np.mean((np.asarray(p) - np.asarray(y)) ** 2))


def calibration_table(test):
    decile = pd.qcut(test["risk"].rank(method="first"), 10, labels=range(1, 11)).astype(int)
    return (
        test.groupby(decile.rename("decile"))
        .agg(n=("bad", "size"), predicted=("risk", "mean"), actual=("bad", "mean"))
        .reset_index()
    )
