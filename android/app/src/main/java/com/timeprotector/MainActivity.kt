package com.timeprotector

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.timeprotector.blocker.BlockOverlay
import com.timeprotector.blocker.RuleStore

class MainActivity : ReactActivity() {

  override fun getMainComponentName(): String = "TimeProtector"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    storeEmergencyIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    storeEmergencyIntent(intent)
  }

  private fun storeEmergencyIntent(intent: Intent?) {
    val pkg = intent?.getStringExtra(BlockOverlay.EXTRA_EMERGENCY_PACKAGE)
    if (!pkg.isNullOrBlank()) {
      RuleStore.setPendingEmergencyPackage(this, pkg)
    }
  }
}
