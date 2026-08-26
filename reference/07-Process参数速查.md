# 07 · Process 参数速查（默认值 toSource 转储）

**本文件由 `scripts/dump-process-params.js` 自动生成，不要手改。**
重新生成：把该脚本送进 PI（`--execute`），它会覆盖本文件。

用途：**设参前查字段名，不要猜。** 本项目踩过的坑几乎都是字段名/签名猜错：
BXT 是 snake_case、SPCC 只设 Name 无效、`Image.MAD()` 首参是 center、
`Image.count()` 不是值域计数、`ChannelCombination` 不会 resize 目标窗口。

超长字符串（SPCC 滤镜曲线等）已截断，完整曲线见 `scripts/spcc-optolong-imx571.jsh`。

---

## SubframeSelector

字段数约 53

```javascript
var P = new SubframeSelector;
P.routine = SubframeSelector.prototype.MeasureSubframes;
P.nonInteractive = false;
P.subframes = [ // subframeEnabled, subframePath, localNormalizationDataPath, drizzlePath
];
P.fileCache = true;
P.subframeScale = 1.0000;
P.cameraGain = 1.0000;
P.cameraResolution = SubframeSelector.prototype.Bits16;
P.siteLocalMidnight = 24;
P.scaleUnit = SubframeSelector.prototype.ArcSeconds;
P.dataUnit = SubframeSelector.prototype.Normalized;
P.trimmingFactor = 0.10;
P.structureLayers = 5;
P.noiseLayers = 0;
P.hotPixelFilterRadius = 1;
P.noiseReductionFilterRadius = 0;
P.minStructureSize = 0;
P.sensitivity = 0.50;
P.peakResponse = 0.50;
P.brightThreshold = 3.00;
P.maxDistortion = 0.60;
P.allowClusteredSources = false;
P.upperLimit = 1.0000;
P.psfFit = SubframeSelector.prototype.Moffat4;
P.psfFitCircular = false;
P.maxPSFFits = 8000;
P.roiX0 = 0;
P.roiY0 = 0;
P.roiX1 = 0;
P.roiY1 = 0;
P.noNoiseAndSignalWarnings = false;
P.pedestalMode = SubframeSelector.prototype.Pedestal_Keyword;
P.pedestal = 0;
P.pedestalKeyword = "";
P.inputHints = "";
P.outputHints = "";
P.outputDirectory = "";
P.outputExtension = ".xisf";
P.outputPrefix = "";
P.outputPostfix = "_a";
P.outputKeyword = "SSWEIGHT";
P.generateHistoryProperties = true;
P.overwriteExistingFiles = false;
P.onError = SubframeSelector.prototype.Continue;
P.approvalExpression = "";
P.weightingExpression = "";
P.sortProperty = SubframeSelector.prototype.Index;
P.graphProperty = SubframeSelector.prototype.PSFSignalWeight;
P.auxGraphProperty = SubframeSelector.prototype.Weight;
P.useFileThreads = true;
P.fileThreadOverload = 1.00;
P.maxFileReadThreads = 0;
P.maxFileWriteThreads = 0;
/*
 * Read-only properties
 *
P.measurements = [ // measurementIndex, measurementEnabled, measurementLocked, measurementPath, measurementWeight, measurementFWHM, measurementEccentricity, measurementPSFSignalWeight, measurementUnused01, measurementSNRWeight, measurementMedian, measurementMedianMeanDev, measurementNoise, measurementNoiseRatio, measurementStars, measurementStarResidual, measurementFWHMMeanDev, measurementEccentricityMeanDev, measurementStarResidualMeanDev, measurementAzimuth, measurementAltitude, measurementPSFFlux, measurementPSFFluxPower, measurementPSFTotalMeanFlux, measurementPSFTotalMeanPowerFlux, measurementPSFCount, measurementMStar, measurementNStar, measurementPSFSNR, measurementPSFScale, measurementPSFScaleSNR
];
 */

```

## CosmeticCorrection

字段数约 22

```javascript
var P = new CosmeticCorrection;
P.targetFrames = [ // enabled, path
];
P.masterDarkPath = "";
P.outputDir = "";
P.outputExtension = ".xisf";
P.prefix = "";
P.postfix = "_cc";
P.generateHistoryProperties = false;
P.overwrite = false;
P.amount = 1.00;
P.cfa = false;
P.useMasterDark = false;
P.hotDarkCheck = false;
P.hotDarkLevel = 1.0000000;
P.coldDarkCheck = false;
P.coldDarkLevel = 0.0000000;
P.useAutoDetect = false;
P.hotAutoCheck = false;
P.hotAutoValue = 3.0;
P.coldAutoCheck = false;
P.coldAutoValue = 3.0;
P.useDefectList = false;
P.defects = [ // defectEnabled, defectIsRow, defectAddress, defectIsRange, defectBegin, defectEnd
];

```

## ScreenTransferFunction  （图标名 STF）

字段数约 2

```javascript
var P = new ScreenTransferFunction;
P.STF = [ // c0, c1, m, r0, r1
   [0.00000, 1.00000, 0.50000, 0.00000, 1.00000],
   [0.00000, 1.00000, 0.50000, 0.00000, 1.00000],
   [0.00000, 1.00000, 0.50000, 0.00000, 1.00000],
   [0.00000, 1.00000, 0.50000, 0.00000, 1.00000]
];
P.interaction = ScreenTransferFunction.prototype.SeparateChannels;

```

## BackgroundNeutralization  （图标名 BN）

字段数约 10

```javascript
var P = new BackgroundNeutralization;
P.backgroundReferenceViewId = "";
P.backgroundLow = 0.0000000;
P.backgroundHigh = 0.1000000;
P.useROI = false;
P.roiX0 = 0;
P.roiY0 = 0;
P.roiX1 = 0;
P.roiY1 = 0;
P.mode = BackgroundNeutralization.prototype.RescaleAsNeeded;
P.targetBackground = 0.0010000;

```

## ColorCalibration  （图标名 CC）

字段数约 25

```javascript
var P = new ColorCalibration;
P.whiteReferenceViewId = "";
P.whiteLow = 0.0000000;
P.whiteHigh = 0.9000000;
P.whiteUseROI = false;
P.whiteROIX0 = 0;
P.whiteROIY0 = 0;
P.whiteROI …<共364字符,已截断>"";
P.backgroundLow = 0.0000000;
P.backgroundHigh = 0.1000000;
P.backgroundUseROI = false;
P.backgroundROIX0 = 0;
P.backgroundROIY0 = 0;
P.backgroundROIX1 = 0;
P.backgroundROIY1 = 0;
P.outputWhiteReferenceMask = false;
P.outputBackgroundReferenceMask = false;

```

## SpectrophotometricColorCalibration  （图标名 SPCC）

字段数约 53

```javascript
var P = new SpectrophotometricColorCalibration;
P.applyCalibration = true;
P.narrowbandMode = false;
P.narrowbandOptimizeStars = false;
P.whiteReferenceSpectrum = "200.5,0.0715066,201.5,0.0689827,202.5,0.0720216,203.5,0.0685511,204.5,0.0712370,205.5,0.0680646,206.5,0.0683024,207.4,0. …<共9620字符,已截断>";
P.whiteReferenceName = "Average Spiral Galaxy";
P.redFilterTrCurve = "400,0.088,402,0.084,404,0.080,406,0.076,408,0.072,410,0.068,412,0.065,414,0.061,416,0.058,418,0.055,420,0.052,422,0.049, …<共1509字符,已截断>";
P.redFilterName = "Sony Color Sensor R-UVIRcut";
P.greenFilterTrCurve = "400,0.089,402,0.086,404,0.082,406,0.079,408,0.075,410,0.071,412,0.066,414,0.062,416,0.058,418,0.053,420,0.049,422,0.045, …<共1509字符,已截断>";
P.greenFilterName = "Sony Color Sensor G-UVIRcut";
P.blueFilterTrCurve = "400,0.438,402,0.469,404,0.496,406,0.519,408,0.539,410,0.557,412,0.572,414,0.586,416,0.599,418,0.614,420,0.631,422,0.637, …<共1509字符,已截断>";
P.blueFilterName = "Sony Color Sensor B-UVIRcut";
P.redFilterWavelength = 656.3;
P.redFilterBandwidth = 3.0;
P.greenFilterWavelength = 500.7;
P.greenFilterBandwidth = 3 …<共203字符,已截断>"1,1.0,500,1.0,1000,1.0,1500,1.0,2000,1.0,2500,1.0";
P.deviceQECurveName = "Ideal QE curve";
P.broadbandIntegrationStepSize = 0.50;
P.narrowbandIntegrationSteps = 10;
P.catalogId = "GaiaDR3SP";
P.limitMagnitude = 12.00;
P.autoLimitMagnitude = true;
P.targetSourceCount = 8000;
P.psfStructureLayers = 5;
P.saturat …<共616字符,已截断>"";
P.backgroundLow = -2.80;
P.backgroundHigh = 2.00;
P.backgroundUseROI = false;
P.backgroundROIX0 = 0;
P.backgroundROIY0 …<共274字符,已截断>"";

```

## SpectrophotometricFluxCalibration  （图标名 SPFC）

字段数约 45

```javascript
var P = new SpectrophotometricFluxCalibration;
P.narrowbandMode = false;
P.grayFilterTrCurve = "";
P.grayFilterName = "";
P.redFilterTrCurve = "";
P.redFilterName = "";
P.greenFilterTrCurve = "";
P.greenFilterName = "";
P.blueFilterTrCurve = "";
P.blueFilterName = "";
P.grayFilterWavelength = 656.3;
P.grayFilterBandwidth = 3.0;
P.redFilterWavelength = 656.3;
P.redFilterBandwidth = 3.0 …<共264字符,已截断>"";
P.deviceQECurveName = "";
P.broadbandIntegrationStepSize = 0.50;
P.narrowbandIntegrationSteps = 10;
P.rejectionLimit = 0.30;
P.catalogId = "GaiaDR3SP";
P.minMagnitude = 0.00;
P.limitMagnitude = 12.00;
P.autoLimitMagnitude = true;
P.psfStructureLayers = 5;
P.saturationTh …<共652字符,已截断>"";

```

## LinearFit

字段数约 3

```javascript
var P = new LinearFit;
P.referenceViewId = "";
P.rejectLow = 0.000000;
P.rejectHigh = 0.920000;

```

## ChannelExtraction

字段数约 4

```javascript
var P = new ChannelExtraction;
P.colorSpace = ChannelExtraction.prototype.RGB;
P.channels = [ // enabled, id
   [true, ""],
   [true, ""],
   [true, ""]
];
P.sampleFormat = ChannelExtraction.prototype.SameAsSource;
P.inheritAstrometricSolution = true;

```

## ChannelCombination

字段数约 3

```javascript
var P = new ChannelCombination;
P.colorSpace = ChannelCombination.prototype.RGB;
P.channels = [ // enabled, id
   [true, ""],
   [true, ""],
   [true, ""]
];
P.inheritAstrometricSolution = true;

```

## LRGBCombination

字段数约 8

```javascript
var P = new LRGBCombination;
P.channels = [ // enabled, id, k
   [true, "", 1.00000],
   [true, "", 1.00000],
   [true, "", 1.00000],
   [true, "", 1.00000]
];
P.mL = 0.500;
P.mc = 0.500;
P.clipHighlights = true;
P.noiseReduction = false;
P.layersRemoved = 4;
P.layersProtected = 2;
P.inheritAstrometricSolution = true;

```

## GradientCorrection  （图标名 GC）

字段数约 24

```javascript
var P = new GradientCorrection;
P.reference = 0.50;
P.lowThreshold = 0.20;
P.lowTolerance = 0.50;
P.highThreshold = 0.05;
P.highTolerance = 0.00;
P.iterations = 15;
P.scale = 5.00;
P.smoothness = 0.40;
P.downsamplingFactor = 16;
P.protection = true;
P.protectionThreshold = 0.10;
P.protectionAmount = 0.50;
P.protectionSmoothingFactor = 16;
P.lowClippingLevel = 0.000076;
P.automaticConvergence = false;
P.convergenceLimit = 0.00001000;
P.maxIterations = 10;
P.useSimplification = false;
P.simplificationDegree = 1;
P.simplificationScale = 1024;
P.generateSimpleModel = false;
P.generateGradientModel = false;
P.generateProtectionMasks = false;
P.gridSamplingDelta = 16;

```

## MultiscaleGradientCorrection  （图标名 MGC）

字段数约 18

```javascript
var P = new MultiscaleGradientCorrection;
P.useMARSDatabase = false;
P.marsDatabaseFiles = [ // enabled, path
];
P.grayMARSFilter = "L";
P.redMARSFilter = "R";
P.greenMARSFilter = "G";
P.blueMARSFilter = "B";
P.referenceImageId = "";
P.gradientScale = 1024;
P.structureSeparation = 3;
P.modelSmoothness = 1.00;
P.minFieldRatio = 0.017;
P.maxFieldRatio  …<共274字符,已截断>"";

```

## DynamicBackgroundExtraction  （图标名 DBE）

字段数约 33

```javascript
var P = new DynamicBackgroundExtraction;
P.data = [ // x, y, z0, w0, z1, w1, z2, w2
];
P.numberOfChannels = 1;
P.derivativeOrder = 2;
P.smoothing = 0.250;
P.ignoreWeights = false;
P.modelId = "";
P.modelWidth = 0;
P.modelHeight = 0;
P.downsample = 2;
P.modelSampleFormat = DynamicBackgroundExtraction.prototype.f32 …<共278字符,已截断>"";
P.correctedImageSampleFormat = DynamicBackgroundExtraction.prototype.SameAsTarget;
P.samples = [ // x, y, radius, symmetries, axialCount, isFixed, z0, w0, z1, w1, z2, w2
];
P.imageWidth = 0;
P.imageHeight = 0;
P.symmetryCenterX = 0.500000;
P.symmetryCenterY = 0.500000;
P.tolerance = 0.500;
P.shadowsRelaxation = 3.000;
P.minSampleFraction = 0.050;
P.defaultSampleRadius = 5;
P.samplesPerRow = 10;
P.minWeight = 0.750;
P.sampleColor = 4292927712;
P.selectedSampleColor = 4278255360;
P.selectedSampleFillColor = 0;
P.badSampleColor = 4294901760;
P.badSampleFillColor = 2164195328;
P.axisColor = 4292927712;

```

## AutomaticBackgroundExtractor  （图标名 ABE）

字段数约 23

```javascript
var P = new AutomaticBackgroundExtractor;
P.tolerance = 1.000;
P.deviation = 0.800;
P.unbalance = 1.800;
P.minBoxFraction = 0.050;
P.maxBackground = 1.0000;
P.minBackground = 0.0000;
P.useBrightnessLimits = false;
P.polyDegree = 4;
P.boxSize = 5;
P.boxSeparation = 5;
P.modelImageSampleFormat = AutomaticBackgroundExtractor.prototype.f32;
P.abeDownsample = 2.00;
P.writeSampleBoxes = false;
P.justTrySamples = false;
P.targetCorrection = AutomaticBackgroundExtractor.prototype.None;
P.normalize = false;
P.discardModel = false;
P.replaceTarget = false;
P.correctedImageId = "";
P.correctedImageSampleFormat = AutomaticBackgroundExtractor.prototype.SameAsTarget;
P.verboseCoefficients = false;
P.compareModel = false;
P.compareFactor = 10.00;

```

## BlurXTerminator  （图标名 BXT）

字段数约 10

```javascript
var P = new BlurXTerminator;
P.ai_file = "BlurXTerminator.4.pb";
P.correct_only = false;
P.correct_first = false;
P.nonstellar_then_stellar = false;
P.lum_only = false;
P.sharpen_stars = 0.50;
P.adjust_halos = 0.00;
P.nonstellar_psf_diameter = 0.00;
P.auto_nonstellar_psf = true;
P.sharpen_nonstellar = 0.50;

```

## NoiseXTerminator  （图标名 NXT）

字段数约 10

```javascript
var P = new NoiseXTerminator;
P.ai_file = "NoiseXTerminator.3.pb";
P.enable_color_separation = false;
P.enable_frequency_separation = false;
P.denoise = 0.90;
P.denoise_color = 0.90;
P.denoise_lf = 0.9;
P.denoise_lf_color = 0.9;
P.frequency_scale = 5.0;
P.iterations = 2;
P.detail = 0.15;

```

## StarXTerminator  （图标名 SXT）

字段数约 4

```javascript
var P = new StarXTerminator;
P.ai_file = "StarXTerminator.lite.nonoise.11.pb";
P.stars = false;
P.unscreen = false;
P.overlap = 0.20;

```

## DeepSNR

字段数约 5

```javascript
var P = new DeepSNR;
P.linear = true;
P.model = DeepSNR.prototype.v2;
P.amount = 1;
P.shadows_clipping = -2.80;
P.target_background = 0.25;

```

## HistogramTransformation  （图标名 HT）

字段数约 1

```javascript
var P = new HistogramTransformation;
P.H = [ // c0, m, c1, r0, r1
   [0.00000000, 0.50000000, 1.00000000, 0.00000000, 1.00000000],
   [0.00000000, 0.50000000, 1.00000000, 0.00000000, 1.00000000],
   [0.00000000, 0.50000000, 1.00000000, 0.00000000, 1.00000000],
   [0.00000000, 0.50000000, 1.00000000, 0.00000000, 1.00000000],
   [0.00000000, 0.50000000, 1.00000000, 0.00000000, 1.00000000]
];

```

## GeneralizedHyperbolicStretch  （图标名 GHS）

字段数约 13

```javascript
var P = new GeneralizedHyperbolicStretch;
P.stretchType = GeneralizedHyperbolicStretch.prototype.ST_GeneralisedHyperbolic;
P.stretchChannel = GeneralizedHyperbolicStretch.prototype.SC_RGB;
P.inverse = false;
P.stretchFactor = 0.000;
P.localIntensity = 0.000;
P.symmetryPoint = 0.000000;
P.highlightProtection = 1.000000;
P.shadowProtection = 0.000000;
P.blackPoint = 0.000000;
P.whitePoint = 1.000000;
P.colourBlend = 1.000;
P.clipType = GeneralizedHyperbolicStretch.prototype.CT_RGBBlend;
P.useRGBWorkingSpace = false;

```

## MaskedStretch

字段数约 12

```javascript
var P = new MaskedStretch;
P.targetBackground = 0.12500000;
P.numberOfIterations = 100;
P.clippingFraction = 0.00050000;
P.backgroundReferenceViewId = "";
P.backgroundLow = 0.00000000;
P.backgroundHigh = 0.05000000;
P.useROI = false;
P.roiX0 = 0;
P.roiY0 = 0;
P.roiX1 = 0;
P.roiY1 = 0;
P.maskType = MaskedStretch.prototype.MaskType_Intensity;

```

## ArcsinhStretch

字段数约 5

```javascript
var P = new ArcsinhStretch;
P.stretch = 1.00;
P.blackPoint = 0.000000;
P.protectHighlights = false;
P.useRGBWS = false;
P.previewClipped = true;

```

## CurvesTransformation  （图标名 CT）

字段数约 22

```javascript
var P = new CurvesTransformation;
P.R = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.Rt = CurvesTransformation.prototype.AkimaSubsplines;
P.G = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.Gt = CurvesTransformation.prototype.AkimaSubsplines;
P.B = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.Bt = CurvesTransformation.prototype.AkimaSubsplines;
P.K = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.Kt = CurvesTransformation.prototype.AkimaSubsplines;
P.A = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.At = CurvesTransformation.prototype.AkimaSubsplines;
P.L = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.Lt = CurvesTransformation.prototype.AkimaSubsplines;
P.a = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.at = CurvesTransformation.prototype.AkimaSubsplines;
P.b = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.bt = CurvesTransformation.prototype.AkimaSubsplines;
P.c = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.ct = CurvesTransformation.prototype.AkimaSubsplines;
P.H = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.Ht = CurvesTransformation.prototype.AkimaSubsplines;
P.S = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 1.00000]
];
P.St = CurvesTransformation.prototype.AkimaSubsplines;

```

## ColorSaturation

字段数约 3

```javascript
var P = new ColorSaturation;
P.HS = [ // x, y
   [0.00000, 0.00000],
   [1.00000, 0.00000]
];
P.HSt = ColorSaturation.prototype.AkimaSubsplines;
P.hueShift = 0.000;

```

## SCNR

字段数约 4

```javascript
var P = new SCNR;
P.amount = 1.00;
P.protectionMethod = SCNR.prototype.AverageNeutral;
P.colorToRemove = SCNR.prototype.Green;
P.preserveLightness = true;

```

## HDRMultiscaleTransform  （图标名 HDRMT）

字段数约 19

```javascript
var P = new HDRMultiscaleTransform;
P.numberOfLayers = 6;
P.numberOfIterations = 1;
P.invertedIterations = true;
P.overdrive = 0.000;
P.medianTransform = false;
P.scalingFunctionData = [
   0.003906,0.015625,0.023438,0.015625,0.003906,
   0.015625,0.0625,0.09375,0.0625,0.015625,
   0.023438,0.09375,0.140625,0.09375,0.023438,
   0.015625,0.0625,0.09375,0.0625,0.015625,
   0.003906,0.015625,0.023438,0.015625,0.003906
];
P.scalingFunctionRowFilter = [
   0.0625,0.25,
   0.375,0.25,
   0.0625
];
P.scalingFunctionColFilter = [
   0.0625,0.25,
   0.375,0.25,
   0.0625
];
P.scalingFunctionName = "B3 Spline (5)";
P.deringing = false;
P.smallScaleDeringing = 0.000;
P.largeScaleDeringing = 0.250;
P.outputDeringingMaps = false;
P.midtonesBalanceMode = HDRMultiscaleTransform.prototype.Automatic;
P.midtonesBalance = 0.500000;
P.toIntensity = false;
P.toLightness = false;
P.preserveHue = false;
P.lightnessMask = false;

```

## LocalHistogramEqualization  （图标名 LHE）

字段数约 5

```javascript
var P = new LocalHistogramEqualization;
P.radius = 64;
P.histogramBins = LocalHistogramEqualization.prototype.Bit8;
P.slopeLimit = 2.0;
P.amount = 1.000;
P.circularKernel = true;

```

## UnsharpMask  （图标名 USM）

字段数约 10

```javascript
var P = new UnsharpMask;
P.sigma = 2.00;
P.amount = 0.80;
P.useLuminance = true;
P.linear = false;
P.deringing = false;
P.deringingDark = 0.1000;
P.deringingBright = 0.0000;
P.outputDeringingMaps = false;
P.rangeLow = 0.0000000;
P.rangeHigh = 0.0000000;

```

## Convolution

字段数约 8

```javascript
var P = new Convolution;
P.mode = Convolution.prototype.Parametric;
P.sigma = 2.00;
P.shape = 2.00;
P.aspectRatio = 1.00;
P.rotationAngle = 0.00;
P.filterSource = "";
P.rescaleHighPass = false;
P.viewId = "";

```

## ATrousWaveletTransform  （图标名 ATWT）

字段数约 25

```javascript
var P = new ATrousWaveletTransform;
P.layers = [ // enabled, biasEnabled, bias, noiseReductionEnabled, noiseReductionThreshold, noiseReductionAmount, noiseReductionIterations
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1]
];
P.scaleDelta = 0;
P.scalingFunctionData = [
   0.25,0.5,0.25,
   0.5,1,0.5,
   0.25,0.5,0.25
];
P.scalingFunctionRowFilter = [
   0.5,
   1,
   0.5
];
P.scalingFunctionColFilter = [
   0.5,
   1,
   0.5
];
P.scalingFunctionNoiseSigma = [
   0.8003,0.2729,0.1198,
   0.0578,0.0287,0.0143,
   0.0072,0.0036,0.0019,
   0.001
];
P.scalingFunctionName = "Linear Interpolation (3)";
P.largeScaleFunction = ATrousWaveletTransform.prototype.NoFunction;
P.curveBreakPoint = 0.75;
P.noiseThresholding = false;
P.noiseThresholdingAmount = 1.00;
P.noiseThreshold = 3.00;
P.softThresholding = true;
P.useMultiresolutionSupport = false;
P.deringing = false;
P.deringingDark = 0.1000;
P.deringingBright = 0.0000;
P.outputDeringingMaps = false;
P.lowRange = 0.0000;
P.highRange = 0.0000;
P.previewMode = ATrousWaveletTransform.prototype.Disabled;
P.previewLayer = 0;
P.toLuminance = true;
P.toChrominance = true;
P.linear = false;

```

## MultiscaleLinearTransform  （图标名 MLT）

字段数约 31

```javascript
var P = new MultiscaleLinearTransform;
P.layers = [ // enabled, biasEnabled, bias, noiseReductionEnabled, noiseReductionThreshold, noiseReductionAmount, noiseReductionIterations
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1],
   [true, true, 0.000, false, 3.000, 1.00, 1]
];
P.transform = MultiscaleLinearTransform.prototype.StarletTransform;
P.scaleDelta = 0;
P.scalingFunctionData = [
   0.25,0.5,0.25,
   0.5,1,0.5,
   0.25,0.5,0.25
];
P.scalingFunctionRowFilter = [
   0.5,
   1,
   0.5
];
P.scalingFunctionColFilter = [
   0.5,
   1,
   0.5
];
P.scalingFunctionNoiseSigma = [
   0.8003,0.2729,0.1198,
   0.0578,0.0287,0.0143,
   0.0072,0.0036,0.0019,
   0.001
];
P.scalingFunctionName = "Linear Interpolation (3)";
P.linearMask = false;
P.linearMaskAmpFactor = 100;
P.linearMaskSmoothness = 1.00;
P.linearMaskInverted = true;
P.linearMaskPreview = false;
P.largeScaleFunction = MultiscaleLinearTransform.prototype.NoFunction;
P.curveBreakPoint = 0.75;
P.noiseThresholding = false;
P.noiseThresholdingAmount = 1.00;
P.noiseThreshold = 3.00;
P.softThresholding = true;
P.useMultiresolutionSupport = false;
P.deringing = false;
P.deringingDark = 0.1000;
P.deringingBright = 0.0000;
P.outputDeringingMaps = false;
P.lowRange = 0.0000;
P.highRange = 0.0000;
P.previewMode = MultiscaleLinearTransform.prototype.Disabled;
P.previewLayer = 0;
P.toLuminance = true;
P.toChrominance = true;
P.linear = false;

```

## MultiscaleMedianTransform  （图标名 MMT）

字段数约 16

```javascript
var P = new MultiscaleMedianTransform;
P.layers = [ // enabled, biasEnabled, bias, noiseReductionEnabled, noiseReductionThreshold, noiseReductionAmount, noiseReductionAdaptive
   [true, true, 0.000, false, 1.0000, 1.00, 0.0000],
   [true, true, 0.000, false, 1.0000, 1.00, 0.0000],
   [true, true, 0.000, false, 1.0000, 1.00, 0.0000],
   [true, true, 0.000, false, 1.0000, 1.00, 0.0000],
   [true, true, 0.000, false, 1.0000, 1.00, 0.0000]
];
P.transform = MultiscaleMedianTransform.prototype.MultiscaleMedianTransform;
P.medianWaveletThreshold = 5.00;
P.scaleDelta = 0;
P.linearMask = false;
P.linearMaskAmpFactor = 100;
P.linearMaskSmoothness = 1.00;
P.linearMaskInverted = true;
P.linearMaskPreview = false;
P.lowRange = 0.0000;
P.highRange = 0.0000;
P.previewMode = MultiscaleMedianTransform.prototype.Disabled;
P.previewLayer = 0;
P.toLuminance = true;
P.toChrominance = true;
P.linear = false;

```

## MorphologicalTransformation  （图标名 MT）

字段数约 10

```javascript
var P = new MorphologicalTransformation;
P.operator = MorphologicalTransformation.prototype.Erosion;
P.interlacingDistance = 1;
P.lowThreshold = 0.000000;
P.highThreshold = 0.000000;
P.numberOfIterations = 1;
P.amount = 1.00;
P.selectionPoint = 0.50;
P.structureName = "";
P.structureSize = 3;
P.structureWayTable = [ // mask
   [[
      0x01,0x01,0x01,
      0x01,0x01,0x01,
      0x01,0x01,0x01
   ]]
];

```

## Binarize

字段数约 4

```javascript
var P = new Binarize;
P.thresholdRK = 0.50000000;
P.thresholdG = 0.50000000;
P.thresholdB = 0.50000000;
P.isGlobal = true;

```

## RangeSelection

字段数约 7

```javascript
var P = new RangeSelection;
P.lowRange = 0.000000;
P.highRange = 1.000000;
P.fuzziness = 0.00;
P.smoothness = 0.00;
P.screening = false;
P.toLightness = true;
P.invert = false;

```

## StarMask

字段数约 16

```javascript
var P = new StarMask;
P.shadowsClipping = 0.00000;
P.midtonesBalance = 0.50000;
P.highlightsClipping = 1.00000;
P.waveletLayers = 5;
P.structureContours = false;
P.noiseThreshold = 0.10000;
P.aggregateStructures = false;
P.binarizeStructures = false;
P.largeScaleGrowth = 2;
P.smallScaleGrowth = 1;
P.growthCompensation = 2;
P.smoothness = 16;
P.invert = false;
P.truncation = 1.00000;
P.limit = 1.00000;
P.mode = StarMask.prototype.StarMask;

```

## PixelMath

字段数约 27

```javascript
var P = new PixelMath;
P.expression = "";
P.expression1 = "";
P.expression2 = "";
P.expression3 = "";
P.useSingleExpression = true;
P.symbols = "";
P.clearImageCacheAndExit = false;
P.cacheGeneratedImages = false;
P.generateOutput = true;
P.singleThreaded = false;
P …<共358字符,已截断>"";
P.newImageWidth = 0;
P.newImageHeight = 0;
P.newImageAlpha = false;
P.newImageColorSpace = PixelMath.prototype.SameAsTarget;
P.newImageSampleFormat = PixelMath.prototype.SameAsTarget;
/*
 * Read-only properties
 *
P.outputData = [ // globalVariableId, globalVariableRK, globalVariableG, globalVariableB
];
 */

```

## Invert

字段数约 0

```javascript
var P = new Invert;

```

## Rescale

字段数约 1

```javascript
var P = new Rescale;
P.mode = Rescale.prototype.RGBK;

```

## Statistics

字段数约 0

```javascript
var P = new Statistics;

```

## DynamicCrop

字段数约 25

```javascript
var P = new DynamicCrop;
P.refWidth = 1;
P.refHeight = 1;
P.outWidth = 1.00;
P.outHeight = 1.00;
P.centerX = 0.50000000;
P.centerY = 0.50000000;
P.width = 1.00000000;
P.height = 1.00000000;
P.angle = 0.0000000000;
P.scaleX = 1.00000000;
P.scaleY = 1.00000000;
P.optimizeFast = true;
P.interpolation = DynamicCrop.prototype.Auto;
P.clampingThreshold = 0.30;
P.smoothness = 1.50;
P.gammaCorrection = false;
P.xResolution = 72.000;
P.yResolution = 72.000;
P.metric = false;
P.forceResolution = false;
P.red = 0.000000;
P.green = 0.000000;
P.blue = 0.000000;
P.alpha = 1.000000;
P.noGUIMessages = false;

```

## IntegerResample

字段数约 8

```javascript
var P = new IntegerResample;
P.zoomFactor = -2;
P.downsamplingMode = IntegerResample.prototype.Average;
P.xResolution = 72.000;
P.yResolution = 72.000;
P.metric = false;
P.forceResolution = false;
P.gammaCorrection = false;
P.noGUIMessages = false;

```

## Resample

字段数约 13

```javascript
var P = new Resample;
P.xSize = 1.0000;
P.ySize = 1.0000;
P.mode = Resample.prototype.RelativeDimensions;
P.absoluteMode = Resample.prototype.ForceWidthAndHeight;
P.xResolution = 72.000;
P.yResolution = 72.000;
P.metric = false;
P.forceResolution = false;
P.interpolation = Resample.prototype.Auto;
P.clampingThreshold = 0.30;
P.smoothness = 1.50;
P.gammaCorrection = false;
P.noGUIMessages = false;

```

## RGBWorkingSpace

字段数约 4

```javascript
var P = new RGBWorkingSpace;
P.channels = [ // Y, x, y
   [0.222491, 0.648431, 0.330856],
   [0.716888, 0.321152, 0.597871],
   [0.060621, 0.155886, 0.066044]
];
P.gamma = 2.20;
P.sRGBGamma = true;
P.applyGlobalRGBWS = false;

```

## ImageIntegration

字段数约 143

```javascript
var P = new ImageIntegration;
P.images = [ // enabled, path, drizzlePath, localNormalizationDataPath
];
P.inputHints = "fits-keywords normalize only-first-image raw cfa signed-is-physical";
P.combination = ImageIntegration.prototype.Average;
P.weightMode = ImageIntegration.prototype.PSFSignalWeight;
P.weightKeyword = "";
P.csvWeightsFilePath = "";
P.weightScale = ImageIntegration.prototype.WeightScale_BWMV;
P.minWeight = 0.005000;
P.csvWeights = "";
P.adaptiveGridSize = 16;
P.adaptiveNoScale = false;
P.ignoreNoiseKeywords = false;
P.normalization = ImageIntegration. …<共1898字符,已截断>"";
P.lowRejectionMapImageId = "";
P.highRejectionMapImageId = "";
P.slopeMapImageId = "";
P.numberOfImages = 0;
P.numberOfChannels = 0;
P.numberOfPixels = 0;
P.totalPixels = 0;
P.outputRangeLow = 0;
P.outputR …<共702字符,已截断>"";
P.finalNoiseAlgorithmG = "";
P.finalNoiseAlgorithmB = "";
P.finalScaleEstimateRK = 0.0000e+00;
P.finalScaleEstimateG = 0.0000e+00;
P.finalScaleEstimateB = 0.0000e+00;
P.finalLocationEstimateRK = 0.0000e+00;
P.finalLocationEstimateG = 0.0000e+00;
P.finalLocationEstimateB = 0.0000e+00;
P.finalPSFTotalFluxEstimateRK = 0.0000e+00;
P.finalPSFTotalFluxEstimateG = 0.0000e+00;
P.finalPSFTotalFluxEstimateB = 0.0000e+00;
P.finalPSFTotalPowerFluxEstimateRK = 0.0000e+00;
P.finalPSFTotalPowerFluxEstimateG = 0.0000e+00;
P.finalPSFTotalPowerFluxEstimateB = 0.0000e+00;
P.finalPSFTotalMeanFluxEstimateRK = 0.0000e+00;
P.finalPSFTotalMeanFluxEstimateG = 0.0000e+00;
P.finalPSFTotalMeanFluxEstimateB = 0.0000e+00;
P.finalPSFTotalMeanPowerFluxEstimateRK = 0.0000e+00;
P.finalPSFTotalMeanPowerFluxEstimateG = 0.0000e+00;
P.finalPSFTotalMeanPowerFluxEstimateB = 0.0000e+00;
P.finalPSFMStarEstimateRK = 0.0000e+00;
P.finalPSFMStarEstimateG = 0.0000e+00;
P.finalPSFMStarEstimateB = 0.0000e+00;
P.finalPSFNStarEstimateRK = 0.0000e+00;
P.finalPSFNStarEstimateG = 0.0000e+00;
P.finalPSFNStarEstimateB = 0.0000e+00;
P.finalPSFCountRK = 0;
P.finalPSFCountG = 0;
P.finalPSFCountB = 0;
P.referenceNoiseReductionRK = 0.0000;
P.referenceNoiseReductionG = 0.0000;
P.referenceNoiseReductionB = 0.0000;
P.medianNoiseReductionRK = 0.0000;
P.medianNoiseReductionG = 0.0000;
P.medianNoiseReductionB = 0.0000;
P.referenceSNRIncrementRK = 0.0000;
P.referenceSNRIncrementG = 0.0000;
P.referenceSNRIncrementB = 0.0000;
P.averageSNRIncrementRK = 0.0000;
P.averageSNRIncrementG = 0.0000;
P.averageSNRIncrementB = 0.0000;
P.imageData = [ // weightRK, weightG, weightB, rejectedLowRK, rejectedLowG, rejectedLowB, rejectedHighRK, rejectedHighG, rejectedHighB
];
 */

```

## StarAlignment

字段数约 76

```javascript
var P = new StarAlignment;
P.structureLayers = 5;
P.noiseLayers = 0;
P.hotPixelFilterRadius = 1;
P.noiseReductionFilterRadius = 0;
P.minStructureSize = 0;
P.sensitivity = 0.50;
P.peakResponse = 0.50;
P.brightThreshold = 3.00;
P.maxStarDistortion = 0.60;
P.allowClusteredSources = false;
P.localMaximaDetectionLimit = 0.75;
P.upperLimit = 1.000;
P.invert = false;
P.distortionModel = "";
P.undistortedReference = false;
P.rigidTransformations = false;
P.distortionCorrection = false;
P.distortionMaxIterati …<共995字符,已截断>"";
P.referenceIsFile = false;
P.targets = [ // enabled, isFile, image
];
P.inputHints = "";
P.outputHints = "";
P.mode = StarAlignment.prototype.RegisterMatch;
P.writeKeywords = true;
P.generateMasks = false;
P.generateDrizzleData …<共392字符,已截断>"";
P.outputExtension = ".xisf";
P.outputPrefix = "";
P.outputPostfix = "_r";
P.maskPostfix = "_m";
P.distortionMapPostfix = "_dm";
P.outputSampleFormat = StarAlignment.prototype.SameAsTarget;
P.overwriteExistingFiles = false;
P.onError = StarAlignment.prototype.Continue;
P.useFileThreads = true;
P.fileThreadOverload = 1.00;
P.maxFileReadThreads = 0;
P.maxFileWriteThreads = 0;
P.memoryLoadControl = true;
P.memoryLoadLimit = 0.85;
/*
 * Read-only properties
 *
P.outputData = [ // outputImage, outputMask, totalPairMatches, inliers, overlapping, regularity, quality, rmsError, rmsErrorDev, peakErrorX, peakErrorY, H11, H12, H13, H21, H22, H23, H31, H32, H33, frameAdaptationBiasRK, frameAdaptationBiasG, frameAdaptationBiasB, frameAdaptationSlopeRK, frameAdaptationSlopeG, frameAdaptationSlopeB, frameAdaptationAvgDevRK, frameAdaptationAvgDevG, frameAdaptationAvgDevB, referenceStarX, referenceStarY, targetStarX, targetStarY, outputDistortionMap
];
 */

```

## LocalNormalization

字段数约 61

```javascript
var P = new LocalNormalization;
P.scale = 1024;
P.noScale = false;
P.globalLocationNormalization = false;
P.truncate = true;
P.backgroundSamplingDelta = 32;
P.rejection = true;
P.referenceRejection = false;
P.lowClippingLevel = 0.000045;
P.highClippingLevel = 0.85;
P.referenceRejectionThreshold = 3.00;
P.targetRejectionThreshold = 3.20;
P.hotPixelFilterRadius = 2;
P.noiseReductionFilterRadius = 0;
P.modelScalingFactor = 8.00;
P.scaleEvaluationMethod = LocalNormalization.prototype.ScaleEvaluationMethod_PSFSignal;
P.localScaleCorrections = false;
P.psfStructureLayers = 5;
P.saturationThreshold = 0.75;
P.saturationRelative = true;
P.rejectionLimit = 0.30;
P.psfNoiseLayers = 1;
P.psfHotPixelFilterRadius = 1;
P.psfNoiseReductionFilterRadius = 0;
P.psfMinStructureSize = 0;
P.psfMinSNR = 40.00;
P.psfAllowClusteredSources = true;
P.psfType = LocalNormalization.prototype.PSFType_Auto;
P.psfGrowth = 1.00;
P.psfMaxStars = 24576;
P.referencePathOrViewId = "";
P.referenceIsView = true;
P.targetItems = [ // enabled, image
];
P.inputHints = "";
P.outputHints = "";
P.generateNormalizedImages = LocalNormalization.prototype.GenerateNormalizedImages_ViewExecutionOnly;
P.generateNormal …<共496字符,已截断>"";
P.outputExtension = ".xisf";
P.outputPrefix = "";
P.outputPostfix = "_n";
P.overwriteExistingFiles = false;
P.onError = LocalNormalization.prototype.OnError_Continue;
P.useFileThreads = true;
 …<共320字符,已截断>"";
/*
 * Read-only properties
 *
P.outputData = [ // outputFilePathXNML, outputFilePath, scaleFactorRK, scaleFactorG, scaleFactorB, valid
];
 */

```

## Debayer

字段数约 79

```javascript
var P = new Debayer;
P.cfaPattern = Debayer.prototype.Auto;
P.debayerMethod = Debayer.prototype.VNG;
P.fbddNoiseReduction = 0;
P.showImages = true;
P.cfaSourceFilePath = "";
P.targetItems = [ // enabled, image
];
P.noGUIMessages = true;
P.evaluateNoise = true;
P.noiseEvaluationAlgorithm = De …<共472字符,已截断>"raw cfa";
P.outputHints = "";
P.outputRGBImages = true;
P.outputSeparateChannels = false;
P.outputDirectory = "";
P.outputExtension = ".xisf";
P.outputPrefix = "";
P.outputPostfix = "_d";
P.generateHistoryProperties = true;
P.generateFITSKeywords = true;
P.overwriteExistingFiles = false;
P.onError = Debay …<共358字符,已截断>"";
P.outputChannelImageR = "";
P.outputChannelImageG = "";
P.outputChannelImageB = "";
P.psfTotalFluxEstimateR = 0.0000e+00;
P.psfTotalFluxEstimateG = 0.0000e+00;
P.psfTotalFluxEstimateB = 0.0000e+00;
P.ps …<共1156字符,已截断>"";
P.noiseAlgorithmG = "";
P.noiseAlgorithmB = "";
P.outputFileData = [ // filePath, psfTotalFluxEstimateR, psfTotalFluxEstimateG, psfTotalFluxEstimateB, psfTotalPowerFluxEstimateR, psfTotalPowerFluxEstimateG, psfTotalPowerFluxEstimateB, psfTotalMeanFluxEstimateR, psfTotalMeanFluxEstimateG, psfTotalMeanFluxEstimateB, psfTotalMeanPowerFluxEstimateR, psfTotalMeanPowerFluxEstimateG, psfTotalMeanPowerFluxEstimateB, psfMStarEstimateR, psfMStarEstimateG, psfMStarEstimateB, psfNStarEstimateR, psfNStarEstimateG, psfNStarEstimateB, psfCountR, psfCountG, psfCountB, noiseEstimateR, noiseEstimateG, noiseEstimateB, noiseFractionR, noiseFractionG, noiseFractionB, noiseScaleLowR, noiseScaleLowG, noiseScaleLowB, noiseScaleHighR, noiseScaleHighG, noiseScaleHighB, noiseAlgorithmR, noiseAlgorithmG, noiseAlgorithmB, channelFilePathR, channelFilePathG, channelFilePathB
];
 */

```

## ImageCalibration

字段数约 69

```javascript
var P = new ImageCalibration;
P.targetFrames = [ // enabled, path
];
P.enableCFA = true;
P.cfaPattern = ImageCalibration.prototype.Auto;
P.inputHints = "fits-keywords normalize only-first-image raw cfa signed-is-physical";
P.outputHints = "properties fits-keywords no-compress-data no-embedded-data no-resolution";
P.pedestal = 0;
P.pedestalMode = ImageCalibration.prototype.Keyword;
P.pedestalKeyword = "";
P.overscanEnabled = false;
P.overscanImageX0 = 0;
P.overscanImageY0 = 0;
P.overscanImageX1 = 0;
P.overscanImageY1 = 0; …<共427字符,已截断>"";
P.masterDarkEnabled = true;
P.masterDarkPath = "";
P.masterFlatEnabled = true;
P.masterFlatPath = "";
P.calibrateBias = false;
P.calibrateDark = false;
P.calibrateFlat = false;
P.optimizeDarks = true;
P.darkOptimizationT …<共975字符,已截断>"";
P.outputExtension = ".xisf";
P.outputPrefix = "";
P.outputPostfix = "_c";
P.outputSampleFormat = ImageCalibration.prototype.f32;
P.outputPedestal = 0;
P.outputPedestalMode = ImageCalibration.p …<共1536字符,已截断>"";
 */

```

## DrizzleIntegration

字段数约 43

```javascript
var P = new DrizzleIntegration;
P.inputData = [ // enabled, path, localNormalizationDataPath
];
P.inputHints = "fits-keywords normalize only-first-image raw cfa signed-is-physical";
P.inputDirectory = "";
P.scale = 2.00;
P.dropShrink = 0.90;
P.kernelFunction = DrizzleIntegration.prototype.Kernel_Square;
P.kernelGridSize = …<共197字符,已截断>"";
P.enableRejection = true;
P.enableImageWeighting = true;
P.enableSurfaceSplines = true;
P.enableLocalDistortion = true …<共495字符,已截断>"";
P.weightImageId = "";
P.numberOfChannels = 0;
P.outputPixels = 0;
P.integratedPixels = 0;
P.outputRangeLow = 0;
P.outputRangeHigh = 0;
P.totalRejectedLowRK = 0;
P.totalRejectedLowG = 0;
P.totalRejectedLowB = 0;
P.totalRejectedHighRK = 0;
P.totalRejectedHighG = 0;
P.totalRejectedHighB = 0;
P.totalData = 0.000;
P.imageData = [ // filePath, weightRK, weightG, weightB, locationRK, locationG, locationB, referenceLocationRK, referenceLocationG, referenceLocationB, scalingFactorRK, scalingFactorG, scalingFactorB, rejectedLowRK, rejectedLowG, rejectedLowB, rejectedHighRK, rejectedHighG, rejectedHighB, totalData
];
 */

```

## FastIntegration

字段数约 75

```javascript
var P = new FastIntegration;
P.referenceImage = "";
P.targets = [ // enabled, image
];
P.inputHints = "";
P.outputHints = "";
P.generateDrizzleData = false;
P.generateLogFiles = false;
P.generateWeightsFile = false;
P.generateImages = false;
P. …<共1751字符,已截断>"";
P.outputExtension = ".xisf";
P.outputPrefix = "";
P.outputPostfix = "_r";
P.overwriteExistingFiles = false;
/*
 * Read-only properties
 *
P.integrationImageId = "";
P.lowRejectionMapImageId = "";
P.highRejectionMapImageId = "";
P.numberOfImages = 0;
P.outputData = [ // registeredImage, outputDrizzleFile, fastAlignment, totalPairMatches, medianError, peakError, H11, H12, H13, H21, H22, H23, H31, H32, H33, referenceStarX, referenceStarY, targetStarX, targetStarY, targetStarFlux
];
 */

```

## NarrowbandNormalization

字段数约 10

```javascript
var P = new NarrowbandNormalization;
P.palette = NarrowbandNormalization.prototype.Palette_HOO;
P.lightness = NarrowbandNormalization.prototype.Lightness_Off;
P.blendMode = NarrowbandNormalization.prototype.Blend_Mode1;
P.haBlend = 0.600;
P.scnr = 0.000;
P.o3Boost = 1.000;
P.s2Boost = 1.000;
P.shadowpoint = 1.000;
P.highlightReduction = 1.000;
P.brightness = 1.000;

```

## MultiscaleAdaptiveStretch

字段数约 16

```javascript
var P = new MultiscaleAdaptiveStretch;
P.aggressiveness = 0.70;
P.targetBackground = 0.150;
P.dynamicRangeCompression = 0.40;
P.contrastRecovery = true;
P.scaleSeparation = 1024;
P.contrastRecoveryIntensity = 1.000;
P.previewLargeScale = false;
P.saturationEnabled = true;
P.saturationAmount = 0.75;
P.saturationBoost = 0.50;
P.saturationLightnessMask = true;
P.backgroundROIEnabled = false;
P.backgroundROIX0 = 0;
P.backgroundROIY0 = 0;
P.backgroundROIWidth = 0;
P.backgroundROIHeight = 0;

```

## TGVDenoise

字段数约 22

```javascript
var P = new TGVDenoise;
P.rgbkMode = true;
P.filterEnabledL = true;
P.filterEnabledC = true;
P.strengthL = 5.00000000;
P.strengthC = 7.00000000;
P.edgeProtectionL = 0.00200000;
P.edgeProtectionC = 0.00300000;
P.smoothnessL = 2.00000000;
P.smoothnessC = 2.00000000;
P.maxIterationsL = 100;
P.maxIterationsC = 100;
P.convergenceEnabledL = false;
P.convergenceEnabledC = false;
P.convergenceLimitL = 0.00400000;
P.convergenceLimitC = 0.00400000;
P.supportEnabled = false;
P.supportViewId = "";
P.supportPreview = false;
P.supportRemovedWaveletLayers = 0;
P.supportShadowsClip = 0.00000;
P.supportHighlightsClip = 1.00000;
P.supportMidtonesBalance = 0.50000;

```

## ACDNR

字段数约 39

```javascript
var P = new ACDNR;
P.applyToLightness = true;
P.applyToChrominance = true;
P.useMaskL = false;
P.useMaskC = false;
P.sigmaL = 1.5;
P.sigmaC = 2.0;
P.shapeL = 0.50;
P.shapeC = 0.50;
P.amountL = 0.90;
P.amountC = 1.00;
P.iterationsL = 3;
P.iterationsC = 3;
P.prefilterMethodL = ACDNR.prototype.None;
P.prefilterMethodC = ACDNR.prototype.None;
P.protectionMethodL = ACDNR.prototype.WeightedAverage3x3;
P.protectionMethodC = ACDNR.prototype.UnweightedAverage3x3;
P.minStructSizeL = 5;
P.minStructSizeC = 5;
P.protectDarkSidesL = true;
P.protectDarkSidesC = true;
P.darkSidesThresholdL = 0.015;
P.darkSidesThresholdC = 0.030;
P.darkSidesOverdriveL = 0.00;
P.darkSidesOverdriveC = 0.00;
P.protectBrightSidesL = true;
P.protectBrightSidesC = true;
P.brightSidesThresholdL = 0.015;
P.brightSidesThresholdC = 0.030;
P.brightSidesOverdriveL = 0.00;
P.brightSidesOverdriveC = 0.00;
P.starProtectionL = true;
P.starProtectionC = true;
P.starThresholdL = 0.030;
P.starThresholdC = 0.030;
P.previewMask = false;
P.maskRemovedWaveletLayers = 1;
P.maskShadowsClipping = 0.00000;
P.maskHighlightsClipping = 1.00000;
P.maskMTF = 0.50000;

```

## StarNet2

字段数约 6

```javascript
var P = new StarNet2;
P.stride = StarNet2.prototype.defStride;
P.mask = false;
P.linear = true;
P.upsample = false;
P.shadows_clipping = -2.80;
P.target_background = 0.25;

```

## ColourMask

字段数约 11

```javascript
var P = new ColourMask;
P.startHue = 0;
P.endHue = 0;
P.minLuminance = 0.000;
P.maxLuminance = 1.000;
P.minChrominance = 0.000;
P.maxChrominance = 1.000;
P.minIntensity = 0.000;
P.maxIntensity = 1.000;
P.maskStrength = 1.000;
P.maskBlur = 0;
P.maskType = ColourMask.prototype.Chrominance;

```

---

## 本机不可用（不是 Process）

（无）

注：WBPP / ImageSolver / LinearDefectDetection 是 **Script** 不是 Process，`new` 不了，见 docs/02 §4。

