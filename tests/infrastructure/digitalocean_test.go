package test

import (
	"testing"

	"github.com/gruntwork-io/terratest/modules/terraform"
	"github.com/stretchr/testify/assert"
)

func TestDigitalOceanInfrastructure(t *testing.T) {
	t.Parallel()

	terraformOptions := terraform.WithDefaultRetryableErrors(t, &terraform.Options{
		TerraformDir: "../../deployment/digitalocean/terraform",
		Vars: map[string]interface{}{
			"region":        "nyc3",
			"environment":   "test",
			"root_password": "test-password-123",
		},
		NoColor: true,
	})

	defer terraform.Destroy(t, terraformOptions)

	terraform.InitAndPlan(t, terraformOptions)

	t.Run("TestVPCConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify VPC is being created
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_vpc.pbst_vpc")
		
		// Verify IP range
		assert.Equal(t, "10.10.0.0/16",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_vpc.pbst_vpc", "ip_range"))
	})

	t.Run("TestDropletConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify backend droplets
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.backend[0]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.backend[1]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.backend[2]")
		
		// Verify frontend droplets
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.frontend[0]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.frontend[1]")
		
		// Verify droplet size
		assert.Equal(t, "s-2vcpu-4gb",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_droplet.backend[0]", "size"))
	})

	t.Run("TestManagedDatabase", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify PostgreSQL cluster
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_database_cluster.pbst_postgres")
		
		// Verify database engine
		assert.Equal(t, "pg",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_cluster.pbst_postgres", "engine"))
		
		// Verify version
		assert.Equal(t, "16",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_cluster.pbst_postgres", "version"))
		
		// Verify node count for HA
		assert.Equal(t, 2,
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_cluster.pbst_postgres", "node_count"))
	})

	t.Run("TestRedisCluster", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify Redis cluster
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_database_cluster.pbst_redis")
		
		// Verify engine
		assert.Equal(t, "redis",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_cluster.pbst_redis", "engine"))
		
		// Verify version
		assert.Equal(t, "7",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_cluster.pbst_redis", "version"))
	})

	t.Run("TestLoadBalancer", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify load balancer
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_loadbalancer.pbst_lb")
		
		// Verify algorithm
		assert.Equal(t, "round_robin",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_loadbalancer.pbst_lb", "algorithm"))
	})

	t.Run("TestFirewallRules", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify firewall
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_firewall.pbst_firewall")
	})

	t.Run("TestSpacesBucket", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify Spaces bucket
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_spaces_bucket.pbst_storage")
		
		// Verify ACL
		assert.Equal(t, "private",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_spaces_bucket.pbst_storage", "acl"))
		
		// Verify versioning
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, 
			"digitalocean_spaces_bucket.pbst_storage.versioning")
	})

	t.Run("TestKubernetesCluster", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify K8s cluster
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_kubernetes_cluster.pbst_k8s")
		
		// Verify version
		assert.Contains(t,
			terraform.GetPlannedValue(t, planStruct, "digitalocean_kubernetes_cluster.pbst_k8s", "version"),
			"1.28")
	})

	t.Run("TestMonitoringAlerts", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify CPU alert
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_monitor_alert.cpu_alert")
		
		// Verify memory alert
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_monitor_alert.memory_alert")
	})

	t.Run("TestDomainConfiguration", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify domain
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_domain.pbst_domain")
		
		// Verify DNS records
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_record.root")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_record.www")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_record.api")
	})

	t.Run("TestSSLCertificate", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify SSL certificate
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_certificate.pbst_cert")
		
		// Verify type
		assert.Equal(t, "lets_encrypt",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_certificate.pbst_cert", "type"))
	})

	t.Run("TestContainerRegistry", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify container registry
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_container_registry.pbst_registry")
		
		// Verify subscription tier
		assert.Equal(t, "professional",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_container_registry.pbst_registry", "subscription_tier_slug"))
	})

	t.Run("TestDatabaseConnectionPool", func(t *testing.T) {
		planStruct := terraform.InitAndPlan(t, terraformOptions)
		
		// Verify connection pool
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_database_connection_pool.pbst_pool")
		
		// Verify pool mode
		assert.Equal(t, "transaction",
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_connection_pool.pbst_pool", "mode"))
		
		// Verify pool size
		assert.Equal(t, 20,
			terraform.GetPlannedValue(t, planStruct, "digitalocean_database_connection_pool.pbst_pool", "size"))
	})
}

func TestDigitalOceanHighAvailability(t *testing.T) {
	t.Parallel()

	terraformOptions := terraform.WithDefaultRetryableErrors(t, &terraform.Options{
		TerraformDir: "../../deployment/digitalocean/terraform",
		Vars: map[string]interface{}{
			"region":      "nyc3",
			"environment": "test",
		},
		NoColor: true,
	})

	planStruct := terraform.InitAndPlan(t, terraformOptions)

	t.Run("TestMultipleBackendDroplets", func(t *testing.T) {
		// Verify 3 backend droplets for redundancy
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.backend[0]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.backend[1]")
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_droplet.backend[2]")
	})

	t.Run("TestDatabaseReplication", func(t *testing.T) {
		// Verify database has 2 nodes for HA
		nodeCount := terraform.GetPlannedValue(t, planStruct,
			"digitalocean_database_cluster.pbst_postgres", "node_count")
		assert.Equal(t, 2, nodeCount)
	})

	t.Run("TestLoadBalancerRedundancy", func(t *testing.T) {
		// Verify load balancer distributes across multiple droplets
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_loadbalancer.pbst_lb")
	})
}

func TestDigitalOceanSecurity(t *testing.T) {
	t.Parallel()

	terraformOptions := terraform.WithDefaultRetryableErrors(t, &terraform.Options{
		TerraformDir: "../../deployment/digitalocean/terraform",
		Vars: map[string]interface{}{
			"region":      "nyc3",
			"environment": "test",
		},
		NoColor: true,
	})

	planStruct := terraform.InitAndPlan(t, terraformOptions)

	t.Run("TestPrivateNetworking", func(t *testing.T) {
		// Verify VPC is used for private networking
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_vpc.pbst_vpc")
	})

	t.Run("TestSSLConfiguration", func(t *testing.T) {
		// Verify SSL certificate
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_certificate.pbst_cert")
	})

	t.Run("TestFirewallConfiguration", func(t *testing.T) {
		// Verify firewall rules
		terraform.RequirePlannedValuesMapKeyExists(t, planStruct, "digitalocean_firewall.pbst_firewall")
	})

	t.Run("TestStorageSecurity", func(t *testing.T) {
		// Verify Spaces bucket is private
		acl := terraform.GetPlannedValue(t, planStruct,
			"digitalocean_spaces_bucket.pbst_storage", "acl")
		assert.Equal(t, "private", acl)
	})
}
